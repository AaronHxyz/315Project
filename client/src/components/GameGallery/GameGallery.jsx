import { useState, useEffect } from "react";
import "./GameGallery.css";

function GameGallery({ images = [] }) {
    const [selectedImage, setSelectedImage] = useState(null);
    const [startIndex, setStartIndex] = useState(0);

    // reset  carousel
    useEffect(() => {
        setStartIndex(0);
    }, [images]);

    useEffect(() => {
        function handleKeyDown(event) {
            if (event.key === "Escape") {
                setSelectedImage(null);
            }
        }

        if (selectedImage) {
            window.addEventListener("keydown", handleKeyDown);
        }

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [selectedImage]);

    // max screenshots
    const visibleImages = images.slice(startIndex, startIndex + 5);

    const maxIndex = Math.max(0, images.length - 5);

    function moveLeft() {
        setStartIndex(current => Math.max(0, current - 1));
    }

    function moveRight() {
        setStartIndex(current => Math.min(maxIndex, current + 1));
    }

    return (
        <div className="game-gallery">

            {/* carousel */}
            <div className="gallery-carousel">

                {/* left arrow */}
                {images.length > 5 && (
                    <button className="gallery-arrow" onClick={moveLeft} disabled={startIndex === 0} aria-label="Previous screenshots">
                        &#10094;
                    </button>
                )}

                {/* visible screenshots */}
                <div className="gallery-images">
                    {visibleImages.map((image, index) => (<img key={startIndex + index} src={image} alt={`Game screenshot ${startIndex + index + 1}`} onClick={() => setSelectedImage(image)}/>))}
                </div>

                {/* right arrow */}
                {images.length > 5 && (
                    <button className="gallery-arrow" onClick={moveRight} disabled={startIndex === maxIndex} aria-label="Next screenshots">
                        &#10095;
                    </button>
                )}

            </div>

            {/* wnlarging image */}
            {selectedImage && (
                <div className="image-overlay" onClick={() => setSelectedImage(null)}>
                    <button  className="close-button" onClick={() => setSelectedImage(null)}>
                        &times;
                    </button>

                    <img src={selectedImage} alt="Enlarged game screenshot" onClick={(event) => event.stopPropagation()}/>
                </div>
            )}

        </div>
    );
}

export default GameGallery;