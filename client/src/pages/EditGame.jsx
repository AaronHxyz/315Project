import { useFetcher, useNavigate, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { getIGDBgame, call, API_BASE_URL, callRaw } from "../api";
import "./EditGame.css";

function EditGame({user}) {

    const navigate = useNavigate();
    const { id } = useParams();

    const [game, setGame] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [company, setCompany] = useState("");
    const [releaseDate, setReleaseDate] = useState("");
    const [platforms, setPlatforms] = useState("");

    const [coverImage, setCoverImage] = useState(null);
    const [originalCover, setOriginalCover] = useState("");
    const [gameImages, setGameImages] = useState([]);

    const [coverPreview, setCoverPreview] = useState(null);
    const [gameImagePreviews, setGameImagePreviews] = useState([]);

    const [changedCover, setChangedCover] = useState(false);
    const [changedImages, setChangedImages] = useState(false);
    const [orignalImageCount, setOriginalImageCount] = useState(0);

    useEffect(() => {
        if (!user) {
            navigate("/game/l"+id);
        }

        let active = true;

        async function fetchGame() {
            try {
                setLoading(true);
                setError("");

                const result = await call(`/games/${id}`, "GET");

                if (!active) {
                    return;
                }
                if (result.created_by !== user.id && user.role !== "admin") {
                    setError("You do not have permission to edit this game.");
                    setLoading(false);
                    return;
                }

                setGame(result);
                setTitle(result.title);
                setDescription(result.description);
                setCompany(result.company);
                setReleaseDate(result.published_at ? result.published_at.split("T")[0] : "");
                setPlatforms(result.platforms.join(", "));
                setOriginalCover(result.cover_splash ? `${API_BASE_URL}/games/${id}/cover.webp` : "");
                setCoverPreview(result.cover_splash ? `${API_BASE_URL}/games/${id}/cover.webp` : null);

                setGameImages(result.assets.map(asset => asset.url));
                setOriginalImageCount(result.assets.length);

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

    useEffect(() => {
        if (!coverImage) {
            setCoverPreview(originalCover || null);
            return;
        }

        const imageUrl = URL.createObjectURL(coverImage);
        setCoverPreview(imageUrl);
        
        return () => URL.revokeObjectURL(imageUrl);
    }, [coverImage, originalCover]);

    useEffect(() => {
        const objectUrls = [];

        const imageUrls = gameImages.map(image => {
            if (typeof image === "string") {
                return image;
            }

            const imageUrl = URL.createObjectURL(image);
            objectUrls.push(imageUrl);

            return imageUrl;
        });

        setGameImagePreviews(imageUrls);

        return () => {
            objectUrls.forEach(url => URL.revokeObjectURL(url));
        };
    }, [gameImages]);

    if (loading) {
        return <div className="edit-game-page"><p>Loading game...</p></div>;
    } 

    if (error || !game) {
        return (
            <div className="edit-game-page">
                <p>{error || "Game not found."}</p>
                <button onClick={() => navigate(-1)}>Go Back</button>
            </div>
        );
    }

    async function submitHandler(event) {
        event.preventDefault();

        const button = document.querySelector(".save-game-button");
        const errorText = document.querySelector(".error-text");
        button.disabled = true;
        errorText.textContent = "";

        try{
            const resp = await call(`/games/${id}`, "PATCH", {
                title,
                description,
                company,
                releaseDate,
                platforms: platforms.split(",").map(p => p.trim()),
            });
        } catch (error) {
            console.error("Error updating game details:", error);
            errorText.textContent = error.message;
            button.disabled = false;
            return;
        }

        if (changedCover){
            try{
                await callRaw(`/games/${id}/cover`, {
                    method: "PUT",
                    body: coverImage,
                    credentials: "include",
                });
            } catch (error) {
                console.error("Error updating cover image:", error);
                errorText.textContent = "Failed to update cover image. Please try again.";
                button.disabled = false;
                return;
            }
        }
        if (changedImages){
            const uploadImgs = gameImages.slice(orignalImageCount);
            try{
                for (const img of uploadImgs){
                    await callRaw(`/games/${id}/images`, {
                        method: "POST",
                        body: img,
                        credentials: "include",
                    });
                }
            } catch (error) {
                console.error("Error uploading game images:", error);
                errorText.textContent = "Failed to update game images. Please try again.";
                button.disabled = false;
                return;
            }
        }
        navigate(`/game/l${id}`);
    }

    

    return (
        <form className="edit-game-page" onSubmit={submitHandler}>

            <h1>Edit Game</h1>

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
                                <div className="edit-game-image" key={index}> <img src={imageUrl} alt={`Game screenshot ${index + 1}`} /> </div>
                            ))}

                            {/* add screenshot button */}
                            {(
                                <>
                                    <label htmlFor="game-images-input" className="add-game-image" > + <span>Add Image</span> </label>

                                    <input id="game-images-input" type="file" accept="image/*" multiple hidden onChange={(event) => {
                                            const selectedImages = Array.from(event.target.files);

                                            setGameImages(previousImages =>
                                                [...previousImages, ...selectedImages]
                                            );

                                            event.target.value = "";
                                            setChangedImages(true);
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

                        <input id="cover-upload-input" type="file" accept="image/*" hidden onChange={(event) => { 
                            setChangedCover(true);
                            setCoverImage(event.target.files[0] || null); }} />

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

                    <input type="text" placeholder="Enter platforms..." value={platforms} onChange={(event) => setPlatforms(event.target.value)} />
                </div>

            </div>

            <button className="save-game-button" type="submit" > Save Changes </button>
            <p className="error-text"></p>

        </form>
    );
}

export default EditGame;
