import ProfileHeader from "../components/Profile/ProfileHeader";
import { GameGrid } from "../components/GameCard/GameGrid";
import { useNavigate } from "react-router";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getUserByHandle, fetchSavedGameUser } from "../api";

import "./Profile.css";

function Profile({ loggedInUser }) {
    const { handle } = useParams();

    const [user, setUser] = useState(null);
    const [pageState, setPageState] = useState('loading');

    const [savedGames, setSavedGames] = useState([]);

    useEffect(() => {
        console.log(`Fetching user data for handle: ${handle}`);
        async function fetchUser() {
            const userData = await getUserByHandle(handle);
            if (!userData){
                setPageState('no_user');
                return;
            }
            setUser(userData);
            const savedGamesData = await fetchSavedGameUser(handle);
            setSavedGames(savedGamesData);
            setPageState('ok');
        }

        fetchUser();
    }, [handle]);

    if (pageState === 'loading') {
        console.log("Loading user data...");
        return (
            <div className="profile-page">
                <h1>Loading...</h1>
            </div>
        );
    }
    if (pageState === 'no_user') {
        console.log("User not found.");
        return (
            <div className="profile-page">
                <h1>User not found</h1>
                <Link to="/browse" className="btn-link">Back to Browse</Link>
            </div>
        );
    }

    return (
        <div className="profile-page">

            <ProfileHeader
                username={user.username}
                email={user.email}
                gamesPlayed={user.gamesPlayed}
                reviews={user.reviews}
                currentlyPlaying={user.currentlyPlaying}
                completed={user.completed}
                has_avatar={user.has_avatar}
                isUser={loggedInUser && loggedInUser.username === user.username}
            />


            <div className="profile-game-section">
                <div className="home-head">
                    <h2>Favorites</h2>
                    { loggedInUser && loggedInUser.username === user.username && (
                        <Link to="/browse" className="btn btn-primary btn-sm">Add Game</Link>
                    )}
                </div>
                <GameGrid
                    games={[...savedGames.filter(game => game.save_type === 'favorite')]}
                    title=""
                    hasLimit={false}
                />
            </div>

            <div className="profile-game-section">
                <div className="home-head">
                    <h2>Currently Playing</h2>
                    { loggedInUser && loggedInUser.username === user.username && (
                        <Link to="/browse" className="btn btn-primary btn-sm">Add Game</Link>
                    )}
                </div>
                <GameGrid
                    games={[...savedGames.filter(game => game.save_type === 'currently_playing')]}
                    title=""
                    hasLimit={false}
                />
            </div>

            <div className="profile-game-section">
                <div className="home-head">
                    <h2>Wishlist</h2>
                    { loggedInUser && loggedInUser.username === user.username && (
                        <Link to="/browse" className="btn btn-primary btn-sm">Add Game</Link>
                    )}
                </div>
                <GameGrid
                    games={[...savedGames.filter(game => game.save_type === 'wishlisted')]}
                    title=""
                    hasLimit={false}
                />
            </div>

        </div>

        
    );
}

export default Profile;