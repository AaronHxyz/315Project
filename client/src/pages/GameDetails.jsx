import * as GameTrailerModule from "../components/GameTrailer/GameTrailer";
import * as GameInfoModule from "../components/GameInfo/GameInfo";
import * as CommentModule from "../components/Comments/UserComment";
import * as GameGalleryModule from "../components/GameGallery/GameGallery";
import * as AdminModule from "./Admin";

import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getIGDBgame, call, API_BASE_URL } from "../api";
import { SaveGame } from "../components/GameInfo/SaveGame";
import {GameComments} from "../components/Comments/GameComments";
import "./GameDetails.css";

const GameTrailer = GameTrailerModule.GameTrailer || GameTrailerModule.default;
const GameInfo = GameInfoModule.GameInfo || GameInfoModule.default;
const Comment = CommentModule.UserComment || CommentModule.default;
const GameGallery = GameGalleryModule.GameGallery || GameGalleryModule.default;
const AdminGameManage = AdminModule.AdminGameManage || AdminModule.default;

function GameDetails({loggedInUser}) {

    const navigate = useNavigate();
    const { id } = useParams();

    const [game, setGame] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [screenshotPreviews, setScreenshotPreviews] = useState([]);
    const [showSaveGame, setShowSaveGame] = useState(false);

    useEffect(() => {
        let active = true;

        async function fetchGame() {
            try {
                setLoading(true);
                setError("");

                const result = await getIGDBgame(id);

                if (!active) {
                    return 
                }

                const developer = result.involved_companies?.find(company => company.developer);

                setGame({
                    id: result.id,
                    title: result.name,
                    releaseDate: result.first_release_date
                        ? new Date(result.first_release_date * 1000).toLocaleDateString()
                        : "Unknown release date",
                    developer: developer?.company?.name || "Unknown developer",
                    cover: result.cover?.url
                        ? `https:${result.cover.url.replace("t_thumb", "t_cover_big")}`
                        : "",
                    screenshots: result.screenshots?.map(
                        image => `https:${image.url.replace("t_thumb", "t_screenshot_big")}`
                    ) || [],
                    trailerId: result.videos?.[0]?.video_id || "",
                    genres: result.genres?.map(genre => genre.name) || [],
                    platforms: result.platforms?.map(platform => platform.name) || [],
                    description: result.summary || "No description available.",
                });

            } catch (err) {
                if (active) {
                    setError(err.message);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }
        async function fetchGameLocal(){
            try {
                setLoading(true);
                setError("");
                // Remove first char of id
                const gameId = id.substring(1);
                const result = await call(`/games/${gameId}`, "GET");
                if (!active) {
                    return 
                }

                setGame({
                    id: result.id,
                    title: result.title,
                    releaseDate: result.published_at ? new Date(result.published_at).toLocaleDateString() : "Unknown release date",
                    developer: result.company || "Unknown developer",
                    cover: result.cover_splash ? API_BASE_URL + "/games/" + result.id + "/cover.webp" : "",
                    screenshots: result.assets?.map(asset => asset.url) || [],
                    trailerId: result.trailer ? result.trailer.split("v=")[1] : "",
                    genres: result.genres || [],
                    platforms: result.platforms || [],
                    description: result.description || "No description available.",
                    created_by: result.created_by,
                    internal_status: result.internal_status,
                    localGame: true
                });
            } catch (err) {
                if (active) {
                    setError(err.message);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        if (isNaN(id)) {
            fetchGameLocal();
        } else {
            fetchGame();
        }


        return () => {
            active = false;
        };
    }, [id]);

    if (loading) {
        return <div className="game-details"><p>Loading game...</p></div>;
    }

    if (error || !game) {
        return <div className="game-details"><p>{error || "Game not found."}</p></div>;
    }

    console.log("Game details loaded:", game);


    return (
        <div className="game-details">

            <div className="game-heading">
                <h1>{game.title}</h1>

                <div className="game-heading-bottom">
                    <p>{game.releaseDate} | {game.developer}</p>

                    <div>
                    {loggedInUser && (
                        <div>
                        <button
                            className="edit-game-button"
                            type="button"
                            onClick={() => setShowSaveGame(!showSaveGame)}>
                            Save Game
                        </button>
                        { showSaveGame && (
                            <SaveGame shown={showSaveGame} gameId={game.id} isLocal={game.localGame} userName={loggedInUser.username} onSaveSuccess={() => navigate(`/profile/${loggedInUser.username}`)}/>
                        )}
                        </div>
                    )}
                    {loggedInUser && (loggedInUser.role === "admin" || loggedInUser.id == game.created_by) && (
                        <>
                            <button
                                className="edit-game-button"
                                type="button"
                                onClick={() => navigate(`/edit-game/${game.id}`)}>
                                Edit Game
                            </button>
                            {loggedInUser.role === "admin" && (
                                <AdminGameManage game={game} setGame={setGame} />
                            )}
                        </>
                    )}
                    </div>
                </div>

            </div>

            <div className="game-main-background">
                <div className="game-main-content">

                    <div className="game-trailer-cover">

                        <div className="game-cover-container">
                            <img src={game.cover} alt={`${game.title} cover`} />
                        </div>
                        
                        <div className="game-trailer-container">
                            {game.trailerId ? (<GameTrailer videoId={game.trailerId} />) : (<p>No trailer available.</p>)}
                        </div>

                    </div>

                    <GameGallery images={game.screenshots} />
                    
                    <GameInfo genres={game.genres} platforms={game.platforms} description={game.description}/>

                </div>
            </div>

            <GameComments gameId={game.id} isLocal={game.localGame} loggedInUser={loggedInUser} />
        </div>
    );
}

export default GameDetails;