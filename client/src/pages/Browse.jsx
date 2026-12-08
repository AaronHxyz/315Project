import "/src/assets/css/index.css";
import { useState, useEffect } from "react";
import { GameGrid } from "/src/components/GameCard/GameGrid";
import { useSearchParams } from "react-router-dom";
import { getBrowseGames } from "../api";

export default function Browse() {
    const [searchParams, setSearchParams] = useSearchParams();

    const [games, setGames] = useState([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const filterValue = searchParams.get("filter") || "";
    const sort = searchParams.get("sort") || "newest";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);

    const gamesPerPage = 30;
    const totalPages = Math.ceil(total / gamesPerPage);

    useEffect(() => {
        let active = true;

        async function loadGames() {
            setLoading(true);
            setError("");

            try {
                const data = await getBrowseGames(page, filterValue, sort);

                if (active) {
                    setGames(data.games);
                    setTotal(data.total);
                }
            } catch (error) {
                console.error("Error loading Browse games:", error);

                if (active) {
                    setError("Could not load games.");
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadGames();

        return () => {
            active = false;
        };
    }, [page, filterValue, sort]);

    function updateFilterForm(newFilter) {
        const params = new URLSearchParams(searchParams);

        if (newFilter) {
            params.set("filter", newFilter);
        } else {
            params.delete("filter");
        }

        params.delete("page");
        setSearchParams(params);
    }

    function updateSortForm(newSort) {
        const params = new URLSearchParams(searchParams);

        if (newSort === "newest") {
            params.delete("sort");
        } else {
            params.set("sort", newSort);
        }

        params.delete("page");
        setSearchParams(params);
    }

    function changePage(newPage) {
        const params = new URLSearchParams(searchParams);

        if (newPage === 1) {
            params.delete("page");
        } else {
            params.set("page", newPage);
        }

        setSearchParams(params);
    }

    function getPageNumbers() {
        const pages = [];

        for (let i = 1; i <= totalPages; i++) {
            if (
                i === 1 ||
                i === totalPages ||
                (i >= page - 2 && i <= page + 2)
            ) {
                pages.push(i);
            } else if (
                i === page - 3 ||
                i === page + 3
            ) {
                pages.push("...");
            }
        }

        return pages;
    }

    if (loading && games.length === 0) {
        return <p>Loading games...</p>;
    }

    if (error && games.length === 0) {
        return <p>{error}</p>;
    }

    return (
        <div className="container">
            <h1>Browse All Games</h1>

            <div className="browse-filters">
                <div className="filter">
                    <p>Filter by:</p>

                    <select value={filterValue} onChange={(e) => updateFilterForm(e.target.value)}>
                        <option value="">All</option>
                        <option value="new">New</option>
                        <option value="trending">Trending</option>
                        <option value="new,trending">New & Trending</option>
                    </select>
                </div>

                <div className="filter">
                    <p>Sort by:</p>

                    <select value={sort}onChange={(e) => updateSortForm(e.target.value)}>
                        <option value="popular">Most Popular</option>
                        <option value="newest">Newest</option>
                        <option value="oldest">Oldest</option>
                        <option value="az">A-Z</option>
                        <option value="za">Z-A</option>
                    </select>
                </div>
            </div>

            {error && <p>{error}</p>}

            {loading ? (
                <p>Loading games...</p>
            ) : (
                <>
                    <GameGrid games={games} hasLimit={false} />

                    {totalPages > 1 && (
                        <div className="pagination">
                            <button onClick={() => changePage(page - 1)} disabled={page === 1} className="pagination-button" >
                                Previous
                            </button>

                            {getPageNumbers().map((pageNumber, index) => (
                                pageNumber === "..." ? (
                                    <span key={`ellipsis-${index}`}>
                                        ...
                                    </span>
                                ) : (
                                    <button key={pageNumber} onClick={() => changePage(pageNumber)} className={`pagination-button ${page === pageNumber ? "active" : ""}`}>
                                        {pageNumber}
                                    </button>
                                )
                            ))}

                            <button onClick={() => changePage(page + 1)} disabled={page === totalPages} className="pagination-button">
                                Next
                            </button>
                        </div>
                    )}

                    <p className="pagination-info">
                        Showing {total === 0 ? 0 : (page - 1) * gamesPerPage + 1}
                        {" - "}
                        {Math.min(page * gamesPerPage, total)}
                        {" of "}
                        {total} games
                    </p>
                </>
            )}
        </div>
    );
}
