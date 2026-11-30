// shows a users profile info things like pfp, username, email, and edit profile button
import { useNavigate } from "react-router-dom";
import { usernameToProfileColor } from "../../utils";
import { API_BASE_URL } from "../../api";

import "./ProfileHeader.css";

function ProfilePicture({ user, className }) {
    if (!className)  className = "profile-header";

    if (!user.has_avatar) return (
        <div className={className} style={{ backgroundColor: usernameToProfileColor(user.username) }}>
            {user.username.charAt(0).toUpperCase()}
        </div>
    )
    else return (
        <div className={className}>
            <img src={API_BASE_URL+"/users/"+user.username+"/avatar.webp"} alt={`${user.username}'s avatar`} />
        </div>
    )
}

export default ProfilePicture;
