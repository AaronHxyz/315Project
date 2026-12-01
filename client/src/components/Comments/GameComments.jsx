// displays info for the game under the image gallery (platformns, genre and description)
import Comment from "../Comments/UserComment";
import { useState, useEffect } from "react";
import { call } from "../../api";

export function GameComments({ loggedInUser, gameId, isLocal }) {

    const [comments, setComments] = useState(null);
    async function fetchComments() {
        try {
            const comments = await call(`/games/${isLocal ? "1" : "0"}-${gameId}/comments`, "GET");
            setComments(comments);
        }
        catch (error) {
            console.error("Error fetching comments:", error);
        }
    }

    useEffect(() => {
        
        fetchComments();
    }, [gameId]);

    async function postComment() {
        const button = document.querySelector(".comment-input button");
        const input = document.querySelector(".comment-input textarea");
        button.disabled = true;
        const commentText = input.value.trim();
        input.value = "";
        input.disabled = true;
        input.placeholder = "Posting comment...";
        try {
            await call(`/games/${isLocal ? "1" : "0"}-${gameId}/comments`, "POST", { comment: commentText });
            fetchComments();
        } catch (error) {
            console.error("Error posting comment:", error);
            alert("Failed to post comment. Please try again.");
            input.value = commentText;
        } finally {
            button.disabled = false;
            input.disabled = false;
            input.placeholder = "Write a comment...";
        }
    }


    return (
        <div className="comment-section">
            <h2>Comments</h2>

            {loggedInUser ? (
                <div className="comment-input">
                    <textarea placeholder="Write a comment..." />
                    <button onClick={()=>postComment()} type="button">Add Comment</button>
                </div>
            ) : (
                <p>You must be logged in to post a comment.</p>
            )}

            {!comments && (
                <p>Loading comments...</p>
            )}
            {comments && comments.length === 0 && (
                <p>No comments yet. Be the first to comment!</p>
            )}
            {comments && comments.length > 0 && (
                <>
                <p>{comments.length} comment{comments.length > 1 ? "s" : ""}</p>
                {comments.map((comment) => (<Comment comment={comment} isAuthor={loggedInUser &&comment.username === loggedInUser.username} />))}
                </>
            )}

        </div>
    );
}

export default GameComments;