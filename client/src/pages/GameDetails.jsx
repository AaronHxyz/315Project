import * as GameTrailerModule from "../components/GameTrailer/GameTrailer";
import * as GameInfoModule from "../components/GameInfo/GameInfo";
import * as CommentModule from "../components/Comments/UserComment";
import * as GameGalleryModule from "../components/GameGallery/GameGallery";
import * as AdminModule from "./Admin";

import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getIGDBgame } from "../api";
import { SaveGame } from "../components/GameInfo/SaveGame";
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

    const comments = [
        {
            id: 1,
            username: "User1",
            text: "This is one of my favourite games!"
        },
        {
            id: 2,
            username: "User2",
            text: "I love the freedom this game gives you."
        }
    ];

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
                    description: result.summary || "No description available."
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

        fetchGame();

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


    return (
        <div className="game-details">

            <div className="game-heading">
                <h1>{game.title}</h1>

                <div className="game-heading-bottom">
                    <p>{game.releaseDate} | {game.developer}</p>

                    {loggedInUser && (
                        <div>
                        <button
                            className="edit-game-button"
                            type="button"
                            onClick={() => setShowSaveGame(!showSaveGame)}>
                            Save Game
                        </button>
                        { showSaveGame && (
                            <SaveGame shown={showSaveGame} gameId={game.id} userName={loggedInUser.username} />
                        )}
                        </div>
                    )}

                    {loggedInUser && loggedInUser.role === "admin" && (
                        <>
                            <button
                                className="edit-game-button"
                                type="button"
                                onClick={() => navigate(`/edit-game/${game.id}`)}>
                                Edit Game
                            </button>
                            <AdminGameManage game={game} />
                        </>
                    )}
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

            <div className="comment-section">
                <h2>Comments</h2>

                <div className="comment-input">
                    <textarea placeholder="Write a comment..." />
                    <button type="button">Add Comment</button>
                </div>

                {comments.map((comment) => (<Comment key={comment.id} username={comment.username} text={comment.text} />))}
            </div>
        </div>
    );
}

export default GameDetails;