import "/src/assets/css/index.css";
import { useState, useEffect } from 'react'
import { GameList } from "/src/components/GameCard/GameGrid";
import { useSearchParams } from 'react-router-dom';
import { searchIGDBgames } from "../api";

export default function SearchGames(){
    const [games, setGames] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [searchParams] = useSearchParams();
    const [q, setQ] = useState(searchParams.get('q') || '');
    const [sort, setSort] = useState(searchParams.get('sort') || 'newest');

    useEffect(() => {
        let active = true;

        async function fetchGames() {
            if (!q.trim()) {
                setGames([]);
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError("");

                const results = await searchIGDBgames(q);

                if (!active) {
                    return 
                }

                const formattedGames = results.map(game => ({
                    id: game.id,
                    title: game.name,
                    cover: game.cover?.url
                        ? `https:${game.cover.url.replace("t_thumb", "t_cover_big")}`
                        : "",
                    publishedAt: game.first_release_date || 0,
                    genres: game.genres?.map(genre => genre.name) || [],
                    platforms: [],
                    description: game.summary || "No description available." }));

                setGames(formattedGames);
            } catch (err) {
                if (active) {
                    setError(err.message);
                    setGames([]);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        fetchGames();

        return () => {
            active = false;
        };
    }, [q]);


    function updateSortForm(newSort) {
        const params = new URLSearchParams(window.location.search);
        params.set("sort", newSort);

        window.history.replaceState( {}, "", `${window.location.pathname}?${params}`);
        setSort(newSort);
    }

    useEffect(() => {
        setQ(searchParams.get("q") || "");
        setSort(searchParams.get("sort") || "newest");

        const navbarSearch = document.querySelector(".navbar-search input");

        if (navbarSearch) {
            navbarSearch.value = searchParams.get("q") || "";
        }
    }, [searchParams]);

    const sortedGames = [...games].sort((a, b) => {
        switch (sort) {
            case "oldest":
                return a.publishedAt - b.publishedAt;
            case "az":
                return a.title.localeCompare(b.title);
            case "za":
                return b.title.localeCompare(a.title);
            case "newest":
            default:
                return b.publishedAt - a.publishedAt;
        }
    });

    return (

        <div className="container">

            <h1>Search Games</h1>
            <div className="browse-filters">
                    <div className="filter">
                    <p>Sort by:</p>
                    <select className="browse-filter" id="serverSort" value={sort} onChange={(event) => updateSortForm(event.target.value)}>
                        <option value="newest">Newest</option>
                        <option value="oldest">Oldest</option>
                        <option value="az">A-Z</option>
                        <option value="za">Z-A</option>
                    </select>
                </div>
            </div>
            <p>Listing Games for '{q}'</p>

            {loading && <p>Searching IGDB...</p>}

            {error && <p>{error}</p>}

            {!loading && !error && q.trim() && sortedGames.length === 0 && (
                <p>No games found matching your search.</p>
            )}

            {!loading && <GameList games={sortedGames} />}

        </div>
    );
}

