// an individual user comment with username, comment text, and like/dislike buttons
import "./UserComment.css";
import { useNavigate } from "react-router-dom";
import { usernameToProfileColor } from "../../utils";
import { call } from "../../api";


function Comment({ comment, isAuthor }) {
    const navigate = useNavigate();

    async function deleteComment() {
        if (!window.confirm("Are you sure you want to delete this comment?")) {
            return;
        }
        try {
            await call(`/games/${comment.game_id}/comments/${comment.id}`, "DELETE");
            document.getElementById(`comment-id-${comment.id}`).remove();
        }
        catch (error) {
            console.error("Error deleting comment:", error);
            alert("Failed to delete comment. Please try again.");
        }
    }
    async function editComment() {
        const newComment = prompt("Edit your comment:", comment.comment);
        if (newComment === null) {
            return; // User cancelled the prompt
        }
        try {
            await call(`/games/${comment.game_id}/comments/${comment.id}`, "PATCH", { comment: newComment });
            document.querySelector(`#comment-id-${comment.id} .comment-body p:last-child`).textContent = newComment;
        }
        catch (error) {
            console.error("Error editing comment:", error);
            alert("Failed to edit comment. Please try again.");
        }
    }

    return (
        <div className="comment" id={`comment-id-${comment.id}`}>
            <div className="comment-content">
                <div className="author-pfp" style={{ backgroundColor: usernameToProfileColor(comment.username) }}>
                    {comment.username.charAt(0).toUpperCase()}
                </div>
                <div className="comment-body">
                    <p className="author-name" onClick={()=>navigate('/profile/'+comment.username)}>{comment.username}</p>
                    <p className="posted-date">{new Date(comment.created_at).toLocaleDateString()}</p>
                    <p>{comment.comment}</p>
                </div>
            </div>
            <div className="comment-action">
                {isAuthor && (
                    <>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => deleteComment()}>Delete</button>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => editComment()}>Edit</button>
                    </>
                )}
            </div>
        </div>
    );
}

export default Comment;