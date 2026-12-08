import "/src/assets/css/index.css";
import { useState, useEffect } from 'react'
import { Link } from "react-router-dom";
import { GameGrid } from "/src/components/GameCard/GameGrid";
import { getFeaturedGames } from "../api";


export default function HomePage(){
    const [newGames, setNewGames] = useState([]);
    const [trendingGames, setTrendingGames] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState([]);

    useEffect(() => {
        async function fetchGames() {
            try {
                setLoading(true);
                setError("");

                const [newResults, trendingResults] = await Promise.all([getFeaturedGames("new"), getFeaturedGames("trending")]);

                setNewGames(newResults);
                setTrendingGames(trendingResults);

            } catch (error){
                console.error("Error loading home page games:", error);
                setError("Unable to load games.");
            } finally {
                setLoading(false);
            }
        }

        fetchGames();
    }, []);

    return (

        <div className="container">

            <div className="home-head">
                <h1>Explore <em>YOUR</em> game library</h1>
                <Link to="/add-game" className="btn btn-primary btn-sm">Add Game</Link>
            </div>

            {loading && <p>Loading games...</p>}

            {error && <p>{error}</p>}

            {!loading && !error && (
                <>

                    <GameGrid games={trendingGames} title="MOST POPULAR" viewAllLink="/browse?sort=popular"/>

                    <GameGrid games={newGames} title="NEW GAMES" viewAllLink="/browse?sort=newest"/>
                    
                </>
            )}

        </div>
    );
}

