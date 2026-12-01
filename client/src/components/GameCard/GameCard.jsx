// displays an games cover image and title, with navigation to its details page\
import { useNavigate } from "react-router-dom";
import { GameInfo } from "../GameInfo/GameInfo";

export function GameCard({ game }){
    const navigate = useNavigate();

    const gameId = game.game_type === 0 ? game.id : `l${game.id}`;
    return (
        <div className="game-card" onClick={() => navigate(`/game/${gameId}`)}>
            <div className="game-card-cover">
                <img src={game.cover} alt={game.title} title="Game cover image from IGDB"/>
            </div>
            <h3>{game.title}</h3>
        </div>
    )
}

export function GameCardList({ game }){
    const navigate = useNavigate();
    const gameId = game.game_type === 0 ? game.id : `l${game.id}`;

    return (
        <div className="game-list-item" onClick={() => navigate(`/game/${gameId}`)}>
            <div className="game-list-cover">
                <img src={game.cover} alt={game.title} title="Game cover image from IGDB"/>
            </div>
            <div className="game-list-details">
                <h3>{game.title}</h3>  
                <div className="game-card-rating">
                    {game.totalRating != null ? ( <> <strong>{game.totalRating.toFixed(1)} / 100</strong> <span>{(game.totalRatingCount ?? 0).toLocaleString()} ratings</span> </>) : (<span>No ratings yet</span>)}
                </div>              
                <GameInfo genres={game.genres} platforms={game.platforms} description={game.description} />
            </div>
        </div>
    )
}

export default GameCard;