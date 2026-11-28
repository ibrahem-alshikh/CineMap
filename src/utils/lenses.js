import { FiZap, FiBookOpen, FiLayers, FiUsers, FiFilm, FiThumbsUp, FiUser } from 'react-icons/fi';

export const LENSES = [
  { id: 'smart', icon: FiZap },
  { id: 'story', icon: FiBookOpen },
  { id: 'genre', icon: FiLayers },
  { id: 'cast', icon: FiUsers },
  { id: 'crew', icon: FiFilm },
];

// colour of a connection on the map
export const KIND_COLORS = { story: '#A78BFA', genre: '#8BC96B', cast: '#F07C63', crew: '#5B9BEF' };
export const KIND_ICONS = { story: FiBookOpen, rec: FiThumbsUp, genre: FiLayers, cast: FiUsers, crew: FiFilm, role: FiUser };
export const NODE_COLORS = { movie: '#E8A23A', tv: '#3FB8AF', person: '#C792EA', root: '#FFD27A' };
