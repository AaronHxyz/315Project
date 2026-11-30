// shows a users profile stat (games played, reviews, currently playing, and completed games)
import "./ProfileStats.css";

function ProfileStats({ gamesPlayed, reviews, currentlyPlaying, favorites }) {
    return (
        <div className="profile-stats">
            <div>
                <strong>{reviews ?? 0}</strong>
                <span>Games Played</span>
            </div>

            <div>
                <strong>{reviews ?? 0}</strong>
                <span>Reviews</span>
            </div>

            <div>
                <strong>{currentlyPlaying ?? 0}</strong>
                <span>Currently Playing</span>
            </div>

            <div>
                <strong>{favorites ?? 0}</strong>
                <span>favorites</span>
            </div>
        </div>
    );
}

export default ProfileStats;