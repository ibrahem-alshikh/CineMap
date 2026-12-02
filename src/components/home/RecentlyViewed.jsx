import { useState } from 'react';
import MovieCard from '../movie/MovieCard';

export default function RecentlyViewed() {
    const [items, setItems] = useState(() => {
        try {
            return JSON.parse(
                localStorage.getItem('recentlyViewed') || '[]'
            );
        } catch {
            return [];
        }
    });

    const clearAll = () => {
        localStorage.removeItem('recentlyViewed');
        setItems([]);
    };

    if (items.length === 0) return null;

    return (
        <section>
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">
                    Recently viewed
                </h2>

                <button
                    onClick={clearAll}
                    className="text-blue-500 hover:underline"
                >
                    Clear all
                </button>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-4">
                {items.map((item, index) => (
                    <div
                        key={`${item.media_type}-${item.id}`}
                        className="w-44 flex-none"
                    >
                        <MovieCard
                            item={item}
                            mediaType={item.media_type}
                            index={index}
                        />
                    </div>
                ))}
            </div>
        </section>
    );
}