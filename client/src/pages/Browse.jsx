import "/src/assets/css/index.css";
import { useState, useEffect } from 'react';
import { GameGrid } from "/src/components/GameCard/GameGrid";
import { useSearchParams } from 'react-router-dom';
import { getBrowseGames } from "../api";

// FLAGS: BITMAP OF BOOL FLAGS
//  0: no flags set
//  1<<0: new
//  1<<1: trending

export default function BrowseGames() {

    const [searchParams, setSearchParams] = useSearchParams();

    const [games, setGames] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Read the initial filter and sort values from the URL
    const [filter, setFilter] = useState(
        filterToFlags(searchParams.get('filter') || '')
    );
    const [filterValue, setFilterValue] = useState(
        searchParams.get('filter') || ''
    );
    const [sort, setSort] = useState(
        searchParams.get('sort') || 'newest'
    );

    // Fetch games from IGDB when the page loads
    useEffect(() => {
        async function loadGames() {
            try {
                const data = await getBrowseGames();
                setGames(data);
            } catch (error) {
                console.error("Error loading Browse games:", error);
                setError("Could not load games.");
            } finally {
                setLoading(false);
            }
        }

        loadGames();
    }, []);

    // Translate comma separated filters into bitmap flags
    function filterToFlags(filter) {
        let flags = 0;
        let filters = new Set(filter.split(','));

        for (let f of filters) {
            switch (f) {
                case 'new':
                    flags |= 1 << 0;
                    break;
                case 'trending':
                    flags |= 1 << 1;
                    break;
            }
        }

        return flags;
    }

    function updateFilterForm(filter) {
        // Update the URL with the new filter
        const params = new URLSearchParams(searchParams);

        if (filter) {
            params.set('filter', filter);
        } else {
            params.delete('filter');
        }

        setSearchParams(params);

        setFilterValue(filter);
        setFilter(filterToFlags(filter));
    }

    function updateSortForm(sort) {
        // Update the URL with the new sort order
        const params = new URLSearchParams(searchParams);

        params.set('sort', sort);
        setSearchParams(params);

        setSort(sort);
    }

    // Update filter and sort state if the URL changes
    useEffect(() => {
        const newFilter = searchParams.get('filter') || '';
        const newSort = searchParams.get('sort') || 'newest';

        setFilterValue(newFilter);
        setFilter(filterToFlags(newFilter));
        setSort(newSort);
    }, [searchParams]);

    // Sort games based on selected sort option
    const sortedGames = [...games].sort((a, b) => {
        switch (sort) {
            case 'oldest':
                return a.publishedAt - b.publishedAt;
            case 'az':
                return a.title.localeCompare(b.title);
            case 'za':
                return b.title.localeCompare(a.title);
            case 'newest':
            default:
                return b.publishedAt - a.publishedAt;
        }
    });

    if (loading) {
        return (
            <div className="container">
                <p>Loading games...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container">
                <p>{error}</p>
            </div>
        );
    }

    return (
        <div className="container">

            <h1>Browse All Games</h1>

            <div className="browse-filters">

                <div className="filter">
                    <p>Filter by:</p>

                    <select
                        className="browse-filter"
                        id="serverFilter"
                        value={filterValue}
                        onChange={(event) => updateFilterForm(event.target.value)}
                    >
                        <option value="">All</option>
                        <option value="new">New</option>
                        <option value="trending">Trending</option>
                        <option value="new,trending">New & Trending</option>
                    </select>
                </div>

                <div className="filter">
                    <p>Sort by:</p>

                    <select
                        className="browse-filter"
                        id="serverSort"
                        value={sort}
                        onChange={(event) => updateSortForm(event.target.value)}
                    >
                        <option value="newest">Newest</option>
                        <option value="oldest">Oldest</option>
                        <option value="az">A-Z</option>
                        <option value="za">Z-A</option>
                    </select>
                </div>

            </div>

            <GameGrid
                games={sortedGames} hasLimit={false} flags={filter}/>

        </div>
    );
}
