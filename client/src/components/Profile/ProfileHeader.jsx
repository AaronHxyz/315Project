// shows a users profile info things like pfp, username, email, and edit profile button
import { useNavigate } from "react-router-dom";
import ProfilePicture from "./pfp";

import ProfileStats from "./ProfileStats";
import "./ProfileHeader.css";

function ProfileHeader({ username, email, gamesPlayed, reviews, currentlyPlaying, favorites, isUser, has_avatar }) {

    const navigate = useNavigate();

    return (
        <div className="profile-header">

            <ProfilePicture user={{ username, has_avatar }} className="profile-picture" />

            <div className="profile-details">

                <div className="profile-user-row">

                    <div className="profile-user-info">
                        <h1>{username}</h1>
                        <p>{email}</p>
                    </div>
                    {isUser && (
                    <button
                        className="edit-profile-button"
                        onClick={() => navigate("/edit-profile")}
                    >
                        Edit Profile
                    </button>
                    )}

                </div>

                <ProfileStats gamesPlayed={gamesPlayed} reviews={reviews} currentlyPlaying={currentlyPlaying} favorites={favorites} />

            </div>
        </div>
    );
}

export default ProfileHeader;
