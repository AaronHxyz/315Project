require("dotenv").config();
const express = require("express");
const session = require("express-session");
const cors = require("cors");
const { getOne, run, get } = require("./postgres");
const bcrypt = require("bcrypt");
const { searchGames, getGamesByID, fetchGamesByIds } = require("./igdb");

const app = express();
const PORT = process.env.PORT || 3001;
app.use(express.json());
app.use(
    cors({
        origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
        credentials: true,
    })
);

app.use(
    session({
        secret: "cmpt315_project",
        resave: false,
        saveUninitialized: false,
    })
);
function requireLogin(req, res, next) {
    if (!req.session.user) {
        return res.status(401).json({ message: "Authentication required" });
    }
    next();
}


// ==========================================
// 1. Login/Authentication Routes
// ==========================================

function isValidUsername(username) {
    return (
        typeof username === "string" &&
        /^[A-Za-z0-9]{3,20}$/.test(username)
    );
}
function isValidPassword(password) {
    return (
        typeof password === "string" &&
        password.length >= 6 &&
        /[A-Za-z]/.test(password) &&
        /[0-9]/.test(password)
    );
}
function isValidEmail(email) {
    return (
        typeof email === "string" &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    );
}

app.post("/api/register", async (req, res) => {
    try {
        const { username, password, email } = req.body;

        if (!isValidUsername(username)) {
            return res.status(400).json({ message: "Invalid username" });
        }
        if (!isValidPassword(password)) {
            return res.status(400).json({ message: "Invalid password" });
        }
        if (!isValidEmail(email)) {
            return res.status(400).json({ message: "Invalid email" });
        }

        const existingUser = await getOne("SELECT * FROM users WHERE username = $1", [username]);
        if (existingUser) {
            return res.status(409).json({ message: "Username already exists" });
        }
        const passwordHash = await bcrypt.hash(password, 10);
        await run("INSERT INTO users (username, password_hash, email) VALUES ($1, $2, $3)", [username, passwordHash, email]);
        res.status(201).json({ message: "User registered successfully" });
    } catch (error) {
        console.error("Error during registration:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.post("/api/login", async (req, res) => {
    try{
        const { username, password } = req.body;

        if (!isValidUsername(username) || !isValidPassword(password)) {
            return res.status(400).json({ message: "Invalid username or password" });
        }

        const user = await getOne("SELECT * FROM users WHERE username = $1", [username]);
        if (!user) {
            return res.status(401).json({ message: "Invalid username or password" });
        }
        const {id, password_hash, role, created_at} = user;
        const passwordMatches = await bcrypt.compare(password, password_hash);
        if (!passwordMatches) {
            return res.status(401).json({ message: "Invalid username or password" });
        }
        req.session.user = {
            id: id,
            username: username,
            role: role,
            created_at: created_at,
        }
        res.status(204).send();
    } catch (error) {
        console.error("Error during login:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});
app.post("/api/logout", requireLogin, (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error("Error during logout:", err);
            return res.status(500).json({ message: "Internal server error" });
        }
        res.status(204).send();
    });
});
app.get("/api/me", requireLogin, (req, res) => {
    res.json(req.session.user);
});

app.get("/api/igdb/search", async (req, res) => {
    try {
        const query = req.query.q;

        if (!query || typeof query !== "string") {
            return res.status(400).json({ message: "A search query is required" });
        }

        const games = await searchGames(query);
        res.json(games);

    } catch (error) { 
        console.error("IGDB search error:", error);

         res.status(500).json({ message: "Failed to search IGDB" });
    }
});

app.get("/api/igdb/games/:id", async (req, res) => {
    try {
        const gameId = Number(req.params.id);

        if (!Number.isInteger(gameId) || gameId <= 0) {
            return res.status(400).json({ message: "Invalid game ID" });
        }

        const game = await getGamesByID(gameId);

        if (!game) {
            return res.status(404).json({ message: "Game not found" });
        }

        res.json(game);

    } catch (error) {
        console.error("IGDB game details error:", error);
        res.status(500).json({ message: "Failed to retrieve game details" });
    }
});


// ==========================================
// 2. User and Saved Games Routes
// ==========================================


app.get("/api/users/:handle", async (req, res) => {
    try {
        const handle = req.params.handle;
        if (!isValidUsername(handle)) {
            return res.status(400).json({ message: "Invalid username" });
        }
        const user = await getOne("SELECT id,username,role,created_at FROM users WHERE username = $1", [handle]);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        res.json(user);
    } catch (error) {
        console.error("Error fetching user data:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.get("/api/users/:handle/games", async (req, res) => {
    try {
        const handle = req.params.handle;
        if (!isValidUsername(handle)) {
            return res.status(400).json({ message: "Invalid username" });
        }
        const user = await getOne("SELECT id FROM users WHERE username = $1", [handle]);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        const gameIds = await get(`SELECT game_id, save_type FROM public."SavedGames" WHERE user_id = $1`, [user.id]);
        if (!gameIds || gameIds.length === 0) {
            return res.json([]);
        }
        const games = await fetchGamesByIds(gameIds.map(g => g.game_id));
        const gamesWithSaveType = games.map((game) => {
            const saveType = gameIds.find((g) => g.game_id === game.id)?.save_type || null;
            return { title: game.name, id: game.id, cover: game.cover.url.replace("t_thumb", "t_cover_big"), save_type: saveType };
        });
        res.json(gamesWithSaveType);
    } catch (error) {
        console.error("Error fetching user's games:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});
app.put("/api/users/@me/games/:saveType/:gameId", requireLogin, async (req, res) => {
    try {
        const { saveType, gameId } = req.params;
        const validSaveTypes = ["currently_playing", "wishlisted", "favorite", "completed"];
        if (!validSaveTypes.includes(saveType)) {
            return res.status(400).json({ message: "Invalid save type" });
        }
        const gameIdNum = Number(gameId);
        if (!Number.isInteger(gameIdNum) || gameIdNum <= 0) {
            return res.status(400).json({ message: "Invalid game ID" });
        }
        const existingEntry = await getOne(`SELECT * FROM public."SavedGames" WHERE user_id = $1 AND game_id = $2`, [req.session.user.id, gameIdNum]);
        if (existingEntry) {
            await run("UPDATE public.\"SavedGames\" SET save_type = $1 WHERE user_id = $2 AND game_id = $3", [saveType, req.session.user.id, gameIdNum]);
        } else {
            await run("INSERT INTO public.\"SavedGames\" (user_id, game_id, save_type) VALUES ($1, $2, $3)", [req.session.user.id, gameIdNum, saveType]);
        }
        res.status(204).send();
    }
    catch (error) {
        console.error("Error saving game:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});
app.delete("/api/users/@me/games/:saveType/:gameId", requireLogin, async (req, res) => {
    try {
        const { saveType, gameId } = req.params;
        const validSaveTypes = ["currently_playing", "wishlisted", "favorite", "completed"];
        if (!validSaveTypes.includes(saveType)) {
            return res.status(400).json({ message: "Invalid save type" });
        }
        const gameIdNum = Number(gameId);
        if (!Number.isInteger(gameIdNum) || gameIdNum <= 0) {
            return res.status(400).json({ message: "Invalid game ID" });
        }
        await run("DELETE FROM public.\"SavedGames\" WHERE user_id = $1 AND game_id = $2 AND save_type = $3", [req.session.user.id, gameIdNum, saveType]);
        res.status(204).send();
    }
    catch (error) {
        console.error("Error deleting saved game:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});


// ==========================================
// 3. Game comments/revies
// ==========================================

app.get("/api/games/:gameId/comments", async (req, res) => {
    try {
        const gameId = Number(req.params.gameId);
        if (!Number.isInteger(gameId) || gameId <= 0) {
            return res.status(400).json({ message: "Invalid game ID" });
        }
        const comments = await get(`
            SELECT
                c.id,
                c.comment,
                c.created_at,
                c.modified_at,
                c.game_id,
                u.username
            FROM public."GameComments" c
            JOIN public."users" u ON c.user_id = u.id
            WHERE c.game_id = $1
            ORDER BY c.created_at DESC
        `, [gameId]);
        res.json(comments);
    } catch (error) {
        console.error("Error fetching comments:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.post("/api/games/:gameId/comments", requireLogin, async (req, res) => {
    try {
        const gameId = Number(req.params.gameId);
        const { comment } = req.body;
        if (!Number.isInteger(gameId) || gameId <= 0) {
            return res.status(400).json({ message: "Invalid game ID" });
        }
        if (typeof comment !== "string" || comment.trim() === "") {
            return res.status(400).json({ message: "Comment cannot be empty" });
        }
        if (comment.length > 1000) {
            return res.status(400).json({ message: "Comment is too long" });
        }
        await run("INSERT INTO public.\"GameComments\" (user_id, game_id, comment) VALUES ($1, $2, $3)", [req.session.user.id, gameId, comment]);
        res.status(201).json({ message: "Created" });
    } catch (error) {
        console.error("Error adding comment:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.patch("/api/games/:gameId/comments/:commentId", requireLogin, async (req, res) => {
    try {
        const gameId = Number(req.params.gameId);
        const commentId = Number(req.params.commentId);
        const { comment } = req.body;
        if (!Number.isInteger(gameId) || gameId <= 0 || !Number.isInteger(commentId) || commentId <= 0) {
            return res.status(400).json({ message: "Invalid game ID or comment ID" });
        }
        if (typeof comment !== "string" || comment.trim() === "") {
            return res.status(400).json({ message: "Comment cannot be empty" });
        }
        if (comment.length > 1000) {
            return res.status(400).json({ message: "Comment is too long" });
        }

        const editCount = await run("UPDATE public.\"GameComments\" SET comment = $1, modified_at = NOW() WHERE id = $2 AND user_id = $3 AND game_id = $4", [comment, commentId, req.session.user.id, gameId]);
        if (editCount === 0) {
            return res.status(404).json({ message: "Comment not found" });
        }
        res.status(204).send();
    }
    catch (error) {
        console.error("Error editing comment:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.delete("/api/games/:gameId/comments/:commentId", requireLogin, async (req, res) => {
    try {
        const gameId = Number(req.params.gameId);
        const commentId = Number(req.params.commentId);
        if (!Number.isInteger(gameId) || gameId <= 0 || !Number.isInteger(commentId) || commentId <= 0) {
            return res.status(400).json({ message: "Invalid game ID or comment ID" });
        }
        const deleteCount = await run("DELETE FROM public.\"GameComments\" WHERE id = $1 AND user_id = $2 AND game_id = $3", [commentId, req.session.user.id, gameId]);
        if (deleteCount === 0) {
            return res.status(404).json({ message: "Comment not found" });
        }
        res.status(204).send();
    }
    catch (error) {
        console.error("Error deleting comment:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});


app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
}); 