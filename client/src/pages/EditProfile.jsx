import { useState } from "react";
import { useNavigate } from "react-router-dom";

import "../components/Profile/ProfileHeader.css";
import "./EditProfile.css";
import { useEffect } from "react";
import { call, callRaw } from "../api";
import ProfilePicture from "../components/Profile/pfp";

function EditProfile({ user, setUser }) {
    const navigate = useNavigate();

    useEffect(() => {
        if (!user) {
            navigate("/login");
        }
    }, [user, navigate]);
    if (!user) {
        return null;
    }

    const [formData, setFormData] = useState({
        username: user.username,
        email: user.email,
        password: "",
    });
    const [avatarFile, setAvatarFile] = useState(null);
    const [changedText, setChangedText] = useState(false);

    return (
        <div className="edit-profile-page">

            <h1 className="edit-profile-title">Edit Profile</h1>

            <div className="profile-header">

                <div onClick={()=>updateLocalPfp()} style={{cursor: "pointer"}}>
                    {!avatarFile ? (
                        <ProfilePicture user={user} className="profile-picture" />
                    ) : (
                        <div className="profile-picture">
                            <img src={URL.createObjectURL(avatarFile)} alt="Profile" />
                        </div>
                    )}
                </div>

                <div className="profile-details">
                    <div className="profile-user-row">
                        <div className="profile-user-info">
                            <h1>{user.username}</h1>
                            <p>{user.email}</p>
                        </div>
                    </div>
                </div>
            </div>
            <div className="container-edit">
                <form onSubmit={handleTextSubmit} className="edit-profile-form">
                    <label>
                        Username:
                        <input
                            type="text"
                            name="username"
                            value={formData.username}
                            onChange={(e) => {
                                setFormData({ ...formData, username: e.target.value });
                                setChangedText(true);
                            }}
                        />
                    </label>

                    <label>
                        Email:
                        <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={(e) => {
                                setFormData({ ...formData, email: e.target.value });
                                setChangedText(true);
                            }}
                        />
                    </label>

                    <label>
                        Password:
                        <input
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={(e) => {
                                setFormData({ ...formData, password: e.target.value });
                                setChangedText(true);
                            }}
                        />
                    </label>

                    <button
                        className="edit-profile-button"
                        type="submit"
                    >
                        Save Changes
                    </button>
                </form>
                <p className="text-danger"></p>
            </div>
        </div>
    );

    async function handleTextSubmit(event) {
        event.preventDefault();
        const err = document.querySelector(".text-danger");
        const button = document.querySelector(".edit-profile-button");
        const username = formData.username;
        const email = formData.email;
        const password = formData.password;


        err.textContent = "";
        button.disabled = true;
        button.textContent = "Saving...";

        if (avatarFile) {
            const formData = new FormData();
            formData.append("avatar", avatarFile);
            try{
                await callRaw("/users/@me/avatar", {
                    method: "PUT",
                    body: avatarFile,
                    credentials: "include",
                });
            } catch (error) {
                err.textContent = error.message;
                button.disabled = false;
                button.textContent = "Save Changes";
                return;
            }
            user.has_avatar = true;
            setUser({ ...user });
        }
        if (!changedText) {
            navigate(`/profile/${user.username}`);
            return;
        }

        try {
            const resp = await call("/users/@me", "PATCH", { username, email, password });
            navigate(`/profile/${resp.username}`);
            setUser(resp);
        } catch (error) {
            err.textContent = error.message;
            button.disabled = false;
            button.textContent = "Save Changes";
        }
    }

    function updateLocalPfp() {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "image/*";
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                setAvatarFile(file);
            }
        };
        input.click();
    }

    function saveProfilePicture() {}
}

export default EditProfile;