import { useFetcher, useNavigate, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { getIGDBgame } from "../api";
import "./EditGame.css";

function EditGame() {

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

    useEffect(() => {

        let active = true;

        async function fetchGame() {
            try {
                setLoading(true);
                setError("");

                const result = await getIGDBgame(id);

                if (!active) {
                    return;
                }

                const developer = result.involved_companies?.find(company => company.developer);

                setGame(result);
                setTitle(result.name || "");
                setDescription(result.summary || "");
                setCompany(developer?.company?.name || "");

                setReleaseDate(result.first_release_date ? new Date(result.first_release_date * 1000).toISOString().split("T")[0] : "");

                setPlatforms(result.platforms?.map(platform => platform.name).join(", ") || "");

                setOriginalCover(result.cover?.url ? `https:${result.cover.url.replace("t_thumb", "t_cover_big")}` : "");

                setGameImages(result.screenshots?.map(image => `https:${image.url.replace("t_thumb", "t_screenshot_big")}`) || []);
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

    

    return (
        <div className="edit-game-page">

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

                        <input id="cover-upload-input" type="file" accept="image/*" hidden onChange={(event) => { setCoverImage(event.target.files[0] || null); }} />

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

            <button className="save-game-button" type="button" onClick={() => alert("Loading and editing works, but saving changes to GameHub is not connected yet.")} > Save Changes </button>

        </div>
    );
}

export default EditGame;
