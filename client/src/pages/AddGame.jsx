import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { call, callRaw } from "../api";

import "./EditGame.css";

function AddGame({user}) {

    const navigate = useNavigate();

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [company, setCompany] = useState("");
    const [releaseDate, setReleaseDate] = useState("");
    const [platforms, setPlatforms] = useState("");
    const [trailer, setTrailer] = useState("");

    const [coverImage, setCoverImage] = useState(null);
    const [coverPreview, setCoverPreview] = useState(null);
    const [gameImagePreviews, setGameImagePreviews] = useState([]);

    useEffect(() => {
        if (!user) {
            navigate("/login");
        }

        if (!coverImage) {
            setCoverPreview(null);
            return;
        }

        const imageUrl = URL.createObjectURL(coverImage);
        setCoverPreview(imageUrl);

        return () => URL.revokeObjectURL(imageUrl);
    }, [coverImage]);

    const [gameImages, setGameImages] = useState([]);

    useEffect(() => {
        const imageUrls = gameImages.map(image =>
            URL.createObjectURL(image)
        );

        setGameImagePreviews(imageUrls);

        return () => {
            imageUrls.forEach(url => URL.revokeObjectURL(url));
        };
    }, [gameImages]);

    async function submitHandler(event) {
        event.preventDefault();

        const button = document.querySelector(".save-game-button");
        const errorText = document.querySelector(".error-text");

        button.disabled = true;
        errorText.textContent = "";

        let gameId;
        try{
            const resp = await call("/games/add", "POST", {
                title,
                description,
                company,
                releaseDate,
                platforms: platforms.split(",").map(p => p.trim()),
                trailer
            });
            gameId = resp.id;
        } catch (error) {
            console.error("Error adding game:", error);
            errorText.textContent = "Failed to add game. Please try again.";
            button.disabled = false;
            return;
        }
        try {
            if (coverImage) {
                await callRaw(`/games/${gameId}/cover`, {
                    method: "PUT",
                    body: coverImage,
                    credentials: "include",
                });
            }
        } catch (error) {
            console.error("Error uploading cover image:", error);
            errorText.textContent = "Failed to upload cover image. Please try again.";
            button.disabled = false;
            return;
        }
        try {
            for (const image of gameImages) {
                await callRaw(`/games/${gameId}/images`, {
                    method: "POST",
                    body: image,
                    credentials: "include",
                });
            }
        } catch (error) {
            console.error("Error uploading game images:", error);
            errorText.textContent = "Failed to upload game images. Please try again.";
            button.disabled = false;
            return;
        }

        navigate(`/game/l${gameId}`);

    }

    return (
        <form className="edit-game-page" id="add-game-form" onSubmit={submitHandler}>

            <h1>Add Game</h1>

            <div className="edit-game-main">

                {/* title, description, screenshots */}
                <div className="edit-game-left">

                    <div className="edit-game-field">
                        <label>Title:</label>

                        <input type="text" placeholder="Enter game title..." value={title} onChange={(event) => setTitle(event.target.value)} />
                    </div>

                    <div className="edit-game-field">
                        <label>Description:</label>

                        <textarea placeholder="Enter game description..." value={description} onChange={(event) => setDescription(event.target.value)} />
                    </div>

                    <div className="edit-game-field">
                        <label>Game Images:</label>

                        <div className="edit-game-images">

                            {/* show uploaded screenshots */}
                            {gameImagePreviews.map((imageUrl, index) => (
                                <div className="edit-game-image" key={index}>
                                    <img src={imageUrl} alt={`Game screenshot ${index + 1}`} />
                                </div>
                            ))}

                            {/* add screenshot button */}
                            {gameImages.length < 5 && (
                                <>
                                    <label htmlFor="game-images-input" className="add-game-image" > + <span>Add Image</span> </label>

                                    <input id="game-images-input" type="file" accept="image/*" multiple hidden onChange={(event) => {
                                            const selectedImages = Array.from(event.target.files);

                                            setGameImages(previousImages =>
                                                [...previousImages, ...selectedImages].slice(0, 5)
                                            );

                                            event.target.value = "";
                                        }}
                                    />
                                </>
                            )}

                        </div>
                    </div>

                </div>

                {/* cover photo */}
                <div className="edit-game-right">

                    <label>Cover Photo:</label>

                    <div className="edit-game-cover">

                        {coverPreview ? (
                            <img src={coverPreview} alt="Cover preview" />
                        ) : (
                            "Cover Preview"
                        )}

                    </div>

                    <div className="cover-upload">

                        <label htmlFor="cover-upload-input" className="browse-button" > Browse </label>

                        <input id="cover-upload-input" type="file" accept="image/*" hidden onChange={(event) => {setCoverImage(event.target.files[0] || null);}} />

                        <span>
                            {coverImage ? coverImage.name : "No photo selected"}
                        </span>

                    </div>

                </div>

            </div>

            {/* game information */}
            <div className="edit-game-extra">

                <div className="edit-game-field">
                    <label>Company:</label>

                    <input type="text" placeholder="Enter company name..." value={company} onChange={(event) => setCompany(event.target.value)} />
                </div>

                <div className="edit-game-field">
                    <label>Release Date:</label>

                    <input type="date" value={releaseDate} onChange={(event) => setReleaseDate(event.target.value)} />
                </div>

                <div className="edit-game-field">
                    <label>Platforms:</label>

                    <input type="text" placeholder="Enter platforms..." value={platforms} onChange={(event) => setPlatforms(event.target.value)}/>
                </div>

                <div className="edit-game-field">
                    <label>Trailer:</label>
                    <input type="text" placeholder="youtube.com/watch?v=...." value={trailer} onChange={(event) => setTrailer(event.target.value)}/>
                </div>

            </div>

            <button className="save-game-button" type="submit"> Add Game </button>
            <p className="error-text"></p>

        </form>
    );


}

export default AddGame;