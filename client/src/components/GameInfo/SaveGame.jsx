// displays info for the game under the image gallery (platformns, genre and description)
import "./GameInfo.css";
import {useEffect, useState} from "react";
import {fetchSavedGameUser, updateSavedGame} from "../../api";

export function SaveGame({ shown, gameId, isLocal, userName, onSaveSuccess }) {
    const [savedState, setSavedState] = useState(null);

    useEffect(() => {
        async function fetchSavedState() {
            try {
                const savedGamesData = await fetchSavedGameUser(userName);
                const gameIdNum = parseInt(gameId, 10);
                const savedGame = savedGamesData.find(savedGame => savedGame.id === gameIdNum && savedGame.game_type === (isLocal ? 1 : 0));
                if (!savedGame) {
                    setSavedState({
                        wishlisted: false,
                        currently_playing: false,
                        favorite: false,
                    });
                    return;
                }
                setSavedState({
                    wishlisted: savedGame.save_type === "wishlisted",
                    currently_playing: savedGame.save_type === "currently_playing",
                    favorite: savedGame.save_type === "favorite",
                });
            } catch (error) {
                console.error("Error fetching saved game state:", error);
            }
        }

        fetchSavedState();
    }, [gameId, userName]);

    async function handleSaveGame(saveType, isSaved) {
        try {
            const success = await updateSavedGame(gameId, isLocal, saveType, isSaved);

            if (!success) {
                throw new Error("Failed to save game.");
            }

            const checkboxStates = {
                wishlisted: false,
                currently_playing: false,
                favorite: false,
            };

            if (isSaved) {
                checkboxStates[saveType] = true;
            }

            setSavedState(checkboxStates);

            if (isSaved) {
                onSaveSuccess();
            }
        } catch (error) {
            console.error("Error updating saved game:", error);
        }
    }

    return (
        <div className="saveGameAbs">
            {!savedState ? (
                <p>Loading saved game state...</p>
            ) : (
                <>
                    {/* Favorite */}
                    <div>
                        <input
                            type="checkbox"
                            id="favorite"
                            checked={savedState.favorite}
                            onChange={(event) => {
                                const isSaved = event.target.checked;
                                setSavedState((currentState) => ({
                                    ...currentState,
                                    favorite: isSaved,
                                }));
                                handleSaveGame('favorite', isSaved);
                            }}
                        />
                        <label htmlFor="favorite">Favorite</label>
                    </div>

                    <div>
                        <input
                            type="checkbox"
                            id="currently_playing"
                            checked={savedState.currently_playing}
                            onChange={(event) => {
                                const isSaved = event.target.checked;
                                setSavedState((currentState) => ({
                                    ...currentState,
                                    currently_playing: isSaved,
                                }));
                                handleSaveGame('currently_playing', isSaved);
                            }}
                        />
                        <label htmlFor="currently_playing">Currently Playing</label>
                    </div>

                    <div>
                        <input
                            type="checkbox"
                            id="wishlisted"
                            checked={savedState.wishlisted}
                            onChange={(event) => {
                                const isSaved = event.target.checked;
                                setSavedState((currentState) => ({
                                    ...currentState,
                                    wishlisted: isSaved,
                                }));
                                handleSaveGame('wishlisted', isSaved);
                            }}
                        />
                        <label htmlFor="wishlisted">Wishlist</label>
                    </div>
                </>
            )}
        </div>
    );
}

export default SaveGame;