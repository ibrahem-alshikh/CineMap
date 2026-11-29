import { createContext, useContext, useRef, useState, useCallback } from 'react';
import { readLS, writeLS } from '../utils/helpers';
import { DEFAULT_SIMILAR_COUNT } from '../config';

const GraphContext = createContext();
export const useGraph = () => useContext(GraphContext);

// Holds the graph (nodes + links), the user's settings and an API cache per node.
// The state lives at app level so the map survives navigating to a details page and back.
export function GraphProvider({ children }) {
  const [nodes, setNodes] = useState([]);
  const [links, setLinks] = useState([]);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | loading | ready | empty | error
  const [error, setError] = useState(null); // { key, retry }
  const [loadingNodeId, setLoadingNodeId] = useState(null);
  const [settings, setSettings] = useState(() => ({
    similarCount: readLS('similarCount', DEFAULT_SIMILAR_COUNT),
    maxNodes: readLS('maxNodes', 50),
    typeFilter: 'all',
    lens: readLS('lens', 'smart'),
    layout: readLS('layout', 'free'),
  }));

  // refs mirror the latest values so async code never reads stale state
  const nodesRef = useRef([]);
  const linkKeys = useRef(new Set());
  const cacheRef = useRef(new Map()); // nodeId -> { same, cross }

  const updateSettings = useCallback((patch) => {
    setSettings((s) => {
      const next = { ...s, ...patch };
      writeLS('similarCount', next.similarCount);
      writeLS('maxNodes', next.maxNodes);
      writeLS('lens', next.lens);
      writeLS('layout', next.layout);
      return next;
    });
  }, []);

  const setRoot = useCallback((root) => {
    nodesRef.current = [{ ...root, isRoot: true }];
    linkKeys.current = new Set();
    setNodes([...nodesRef.current]);
    setLinks([]);
    setSelectedNodeId(root.id);
    setStatus('ready');
    setError(null);
  }, []);

  // picks = [{ node, rel }]; new nodes spawn at the parent's position so the physics looks natural
  const addNodes = useCallback((parentId, picks) => {
    const parent = nodesRef.current.find((n) => n.id === parentId);
    const known = new Set(nodesRef.current.map((n) => n.id));
    const newNodes = [];
    const newLinks = [];
    picks.forEach(({ node, kind, reasons, score }) => {
      if (!known.has(node.id)) {
        newNodes.push({ ...node, x: parent?.x, y: parent?.y, _born: Date.now() });
        known.add(node.id);
      }
      const key = `${parentId}>${node.id}`;
      if (!linkKeys.current.has(key)) {
        linkKeys.current.add(key);
        newLinks.push({ source: parentId, target: node.id, kind, reasons, score });
      }
    });
    if (parent) parent.expanded = true;
    nodesRef.current = [...nodesRef.current, ...newNodes];
    setNodes(nodesRef.current);
    setLinks((l) => [...l, ...newLinks]);
  }, []);

  const reset = useCallback(() => {
    const root = nodesRef.current.find((n) => n.isRoot);
    if (root) setRoot({ ...root, x: undefined, y: undefined, expanded: false });
    return root;
  }, [setRoot]);

  const clear = useCallback(() => {
    nodesRef.current = [];
    linkKeys.current = new Set();
    setNodes([]);
    setLinks([]);
    setSelectedNodeId(null);
    setStatus('idle');
  }, []);

  const value = {
    nodes, links, selectedNodeId, setSelectedNodeId,
    status, setStatus, error, setError,
    loadingNodeId, setLoadingNodeId,
    settings, updateSettings,
    nodesRef, cacheRef,
    setRoot, addNodes, reset, clear,
    stats: {
      totalNodes: nodes.length,
      maxNodes: settings.maxNodes,
      isAtLimit: nodes.length >= settings.maxNodes,
    },
  };
  return <GraphContext.Provider value={value}>{children}</GraphContext.Provider>;
}
