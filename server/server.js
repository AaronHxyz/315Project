require("dotenv").config();
const express = require("express");
const session = require("express-session");
const cors = require("cors");
const { getOne, run, get } = require("./postgres");
const bcrypt = require("bcrypt");

const { searchGames, getGamesByID,  getFeaturedGames, fetchGamesByIds, getBrowseGames } = require("./igdb");
const sharp = require('sharp');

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
function requireAdmin(req, res, next) {
    if (!req.session.user || req.session.user.role !== "admin") {
        return res.status(403).json({ message: "Missing Access" });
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
        const {id, password_hash, role, created_at, email} = user;
        const passwordMatches = await bcrypt.compare(password, password_hash);
        if (!passwordMatches) {
            return res.status(401).json({ message: "Invalid username or password" });
        }
        req.session.user = {id: id, username: username, role: role, created_at: created_at, email: email}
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

        if (!query || !query.trim()) {
            return res.json([]);
        }

        const igdbGames = await searchGames(query);
        const localGames = await get(
            `SELECT id, title, description, company, published_at,
                    platforms, cover_splash
             FROM public."Games"
             WHERE internal_status = 'public'
             AND title ILIKE $1`,
            [`%${query.trim()}%`]
        );

        const formattedIGDB = igdbGames.map(game => ({
            id: game.id,
            game_type: 0,
            title: game.name,
            cover: game.cover?.url ? `https:${game.cover.url.replace("t_thumb", "t_cover_big")}` : "",
            publishedAt: game.first_release_date || 0,
            genres: game.genres?.map(genre => genre.name) || [],
            platforms: [],
            description: game.summary || "No description available."
        }));

        const formattedLocal = localGames.map(game => ({
            id: game.id,
            game_type: 1,
            title: game.title,
            cover: game.cover_splash ? `${req.protocol}://${req.get('host')}/api/games/${game.id}/cover.webp` : "",
            publishedAt: game.published_at ? Math.floor(new Date(game.published_at).getTime() / 1000) : 0,
            genres: [],
            platforms: Array.isArray(game.platforms)? game.platforms : [],
            description: game.description || "No description available."
        }));

        res.json([...formattedIGDB, ...formattedLocal]);

    } catch (error) { 
        console.error("Error searching games:", error);
        res.status(500).json({ error: "Failed to search for games" });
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

app.get("/api/v1/games/featured/:filter", async (req, res) => {
    try {
        const filter = req.params.filter;

        if (filter != "new" && filter != "trending") {
            return res.status(400).json({message: "Invalid featured games filter"});
        }

        const games = await getFeaturedGames(filter);

        res.json(games);

    } catch (error) {
        console.error("Featured games error:", error);

        res.status(500).json({
            message: "Failed to retrieve featured games"
        });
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
                const user = await getOne(`
            SELECT
                u.id, u.username, u.role, u.created_at, u.avatar IS NOT NULL AS has_avatar, ( SELECT COUNT(*)::int FROM public."GameComments" c WHERE c.user_id = u.id ) AS reviews, ( SELECT COUNT(*)::int FROM public."SavedGames" sg WHERE sg.user_id = u.id AND sg.save_type = 'currently_playing') AS "currentlyPlaying", ( SELECT COUNT(*)::int FROM public."SavedGames" sg WHERE sg.user_id = u.id AND sg.save_type = 'favorite') AS favorites FROM users u WHERE u.username = $1`, [handle]);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        res.json(user);
    } catch (error) {
        console.error("Error fetching user data:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.get("/api/users/:handle/avatar.webp", async (req, res) => {
    try {
        const handle = req.params.handle;
        if (!isValidUsername(handle)) {
            return res.status(400).json({ message: "Invalid username" });
        }
        const user = await getOne("SELECT avatar FROM users WHERE username = $1", [handle]);
        if (!user || !user.avatar) {
            return res.status(400).json({ message: "User has no avatar" });
        }
        res.setHeader("Content-Type", "image/webp");
        res.send(user.avatar);
    } catch (error) {
        console.error("Error fetching user avatar:", error);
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
        const gameIds = await get(`SELECT game_id, save_type, game_type FROM public."SavedGames" WHERE user_id = $1`, [user.id]);
        if (!gameIds || gameIds.length === 0) {
            return res.json([]);
        }
        const igDbGameIds = gameIds.filter(g => g.game_type === 0).map(g => g.game_id);
        const localGameIds = gameIds.filter(g => g.game_type === 1).map(g => g.game_id);

        let igDbGames = [];
        if (igDbGameIds.length > 0) {
            const games = await fetchGamesByIds(igDbGameIds);
            igDbGames = games.map((game) => {
                const saveType = gameIds.find((g) => g.game_id === game.id)?.save_type || null;
                return { title: game.name, id: game.id, cover: game.cover.url.replace("t_thumb", "t_cover_big"), save_type: saveType, game_type: 0 };
            });
        }
        
        let localGames = [];
        if (localGameIds.length > 0) {
            const localGamesDb = await get(`SELECT id, title, cover_splash FROM public."Games" WHERE id = ANY($1)`, [localGameIds]);
            localGames = localGamesDb.map((game) => {
                const saveType = gameIds.find((g) => g.game_id === game.id)?.save_type || null;
                const cover = req.protocol + '://' + req.get('host') + '/api/games/' + game.id + '/cover.webp';
                return { title: game.title, id: game.id, cover: cover, save_type: saveType, game_type: 1 };
            });
        }

        res.json([...igDbGames, ...localGames]);
    } catch (error) {
        console.error("Error fetching user's games:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});
app.put("/api/users/@me/games/:saveType/:gameType-:gameId", requireLogin, async (req, res) => {
    try {
        const { saveType, gameId } = req.params;
        const validSaveTypes = ["currently_playing", "wishlisted", "favorite", "completed"];
        if (!validSaveTypes.includes(saveType)) {
            return res.status(400).json({ message: "Invalid save type" });
        }
        const gameType = req.params.gameType;
        if (gameType !== "0" && gameType !== "1") {
            return res.status(400).json({ message: "Invalid game type" });
        }

        const gameIdNum = Number(gameId);
        if (!Number.isInteger(gameIdNum) || gameIdNum <= 0) {
            return res.status(400).json({ message: "Invalid game ID" });
        }
        const existingEntry = await getOne(`SELECT * FROM public."SavedGames" WHERE user_id = $1 AND game_id = $2 AND game_type = $3`, [req.session.user.id, gameIdNum, gameType]);
        if (existingEntry) {
            await run("UPDATE public.\"SavedGames\" SET save_type = $1 WHERE user_id = $2 AND game_id = $3 AND game_type = $4", [saveType, req.session.user.id, gameIdNum, gameType]);
        } else {
            await run("INSERT INTO public.\"SavedGames\" (user_id, game_id, save_type, game_type) VALUES ($1, $2, $3, $4)", [req.session.user.id, gameIdNum, saveType, gameType]);
        }
        res.status(204).send();
    }
    catch (error) {
        console.error("Error saving game:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});
app.delete("/api/users/@me/games/:saveType/:gameType-:gameId", requireLogin, async (req, res) => {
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
        const gameType = req.params.gameType;
        if (gameType !== "0" && gameType !== "1") {
            return res.status(400).json({ message: "Invalid game type" });
        }
        await run("DELETE FROM public.\"SavedGames\" WHERE user_id = $1 AND game_id = $2 AND save_type = $3 AND game_type = $4", [req.session.user.id, gameIdNum, saveType, gameType]);
        res.status(204).send();
    }
    catch (error) {
        console.error("Error deleting saved game:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.get("/api/v1/games/browse", async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const filter = req.query.filter || "";
        const sort = req.query.sort || "newest";

        const result = await getBrowseGames(page, filter, sort);

        res.json(result);
    } catch (error) {
        console.error("Error fetching Browse games:", error);
        res.status(500).json({ message: "Failed to fetch games" });
    }
})

// ==========================================
// 2b. Update current user profile
// ==========================================

app.patch("/api/users/@me", requireLogin, async (req, res) => {
    try {
        const { email, username, password} = req.body;
        if (email && !isValidEmail(email)) {
            return res.status(400).json({ message: "Invalid email" });
        }
        if (username && !isValidUsername(username)) {
            return res.status(400).json({ message: "Invalid username" });
        }
        if (password && !isValidPassword(password)) {
            return res.status(400).json({ message: "Invalid password" });
        }

        const updates = [];
        const values = [];
        let index = 1;
        if (email) {
            updates.push(`email = $${index++}`);
            values.push(email);
        }
        if (username) {
            updates.push(`username = $${index++}`);
            values.push(username);
            const existingUser = await getOne("SELECT * FROM users WHERE username = $1 AND id != $2", [username, req.session.user.id]);
            if (existingUser) {
                return res.status(409).json({ message: "Username already exists" });
            }
        }
        if (password) {
            const passwordHash = await bcrypt.hash(password, 10);
            updates.push(`password_hash = $${index++}`);
            values.push(passwordHash);
        }

        if (updates.length === 0) {
            return res.status(400).json({ message: "No valid fields to update" });
        }
        const updateQuery = `UPDATE users SET ${updates.join(", ")} WHERE id = $${index} RETURNING id, username, role, created_at, email`;
        values.push(req.session.user.id);
        const updatedUser = await getOne(updateQuery, values);
        if (!updatedUser) {
            return res.status(404).json({ message: "User not found" });
        }

        if (email) req.session.user.email = email;
        if (username) req.session.user.username = username;
        res.json(updatedUser);
    }
    catch (error) {
        console.error("Error updating user profile:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.put("/api/users/@me/avatar", requireLogin, express.raw({ type: 'image/*', limit: '10mb' }), async (req, res) => {
    try {
        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
            return res.status(400).json({ error: 'No image bytes provided' });
        }

        // resize the image to 256x256
        const webpBuffer = await sharp(req.body)
            .resize(256, 256)
            .webp({ quality: 80 })
            .toBuffer();

        const updateCount = await run("UPDATE users SET avatar = $1 WHERE id = $2", [webpBuffer, req.session.user.id]);
        if (updateCount === 0) {
            return res.status(404).json({ message: "User not found" });
        }
        res.status(204).send();
    } catch (error) {
        console.error("Error updating user avatar:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// ==========================================
// 3. Game comments/revies
// ==========================================

app.get("/api/games/:gameType-:gameId/comments", async (req, res) => {
    try {
        const gameId = Number(req.params.gameId);
        if (!Number.isInteger(gameId) || gameId <= 0) {
            return res.status(400).json({ message: "Invalid game ID" });
        }
        const gameType = req.params.gameType;
        if (gameType !== "0" && gameType !== "1") {
            return res.status(400).json({ message: "Invalid game type" });
        }

        const comments = await get(`
            SELECT
                c.id,
                c.comment,
                c.created_at,
                c.modified_at,
                c.game_id,
                u.username,
                u.avatar is not NULL as has_avatar
            FROM public."GameComments" c
            JOIN public."users" u ON c.user_id = u.id
            WHERE c.game_id = $1 AND c.game_type = $2
            ORDER BY c.created_at DESC
        `, [gameId, gameType]);
        res.json(comments);
    } catch (error) {
        console.error("Error fetching comments:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.post("/api/games/:gameType-:gameId/comments", requireLogin, async (req, res) => {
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
        const gameType = req.params.gameType;
        if (gameType !== "0" && gameType !== "1") {
            return res.status(400).json({ message: "Invalid game type" });
        }
        await run("INSERT INTO public.\"GameComments\" (user_id, game_id, comment, game_type) VALUES ($1, $2, $3, $4)", [req.session.user.id, gameId, comment, gameType]);
        res.status(201).json({ message: "Created" });
    } catch (error) {
        console.error("Error adding comment:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.patch("/api/games/:gameType-:gameId/comments/:commentId", requireLogin, async (req, res) => {
    try {
        const gameId = Number(req.params.gameId);
        const commentId = Number(req.params.commentId);
        const { comment } = req.body;
        if (!Number.isInteger(gameId) || gameId <= 0 || !Number.isInteger(commentId) || commentId <= 0) {
            return res.status(400).json({ message: "Invalid game ID or comment ID" });
        }
        const gameType = req.params.gameType;
        if (gameType !== "0" && gameType !== "1") {
            return res.status(400).json({ message: "Invalid game type" });
        }
        
        if (typeof comment !== "string" || comment.trim() === "") {
            return res.status(400).json({ message: "Comment cannot be empty" });
        }
        if (comment.length > 1000) {
            return res.status(400).json({ message: "Comment is too long" });
        }

        const editCount = await run("UPDATE public.\"GameComments\" SET comment = $1, modified_at = NOW() WHERE id = $2 AND user_id = $3 AND game_id = $4 AND game_type = $5", [comment, commentId, req.session.user.id, gameId, gameType]);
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

app.delete("/api/games/:gameType-:gameId/comments/:commentId", requireLogin, async (req, res) => {
    try {
        const gameId = Number(req.params.gameId);
        const commentId = Number(req.params.commentId);
        if (!Number.isInteger(gameId) || gameId <= 0 || !Number.isInteger(commentId) || commentId <= 0) {
            return res.status(400).json({ message: "Invalid game ID or comment ID" });
        }
        const gameType = req.params.gameType;
        if (gameType !== "0" && gameType !== "1") {
            return res.status(400).json({ message: "Invalid game type" });
        }
        const deleteCount = await run("DELETE FROM public.\"GameComments\" WHERE id = $1 AND user_id = $2 AND game_id = $3 AND game_type = $4", [commentId, req.session.user.id, gameId, gameType]);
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


// ==========================================
// 4. Adding Games / Modifying Games
// ==========================================

app.post("/api/games/add", requireLogin, async (req, res) => {
    try {
        const { title, description, company, releaseDate, platforms, trailer } = req.body;


        if(!title || typeof title !== "string" || title.length > 255){
            return res.status(400).json({ message: "Invalid title" });
        }
        if (!description || typeof description !== "string" || description.length > 1000) {
            return res.status(400).json({ message: "Invalid description" });
        }
        if (!company || typeof company !== "string" || company.length > 255) {
            return res.status(400).json({ message: "Invalid company" });
        }
        if (!releaseDate || isNaN(Date.parse(releaseDate))) {
            return res.status(400).json({ message: "Invalid release date" });
        }
        if (!Array.isArray(platforms) || platforms.some(p => typeof p !== "string" || p.length > 100)) {
            return res.status(400).json({ message: "Invalid platforms" });
        }
        if (!trailer || typeof trailer !== "string" || !/^https?:\/\/(www\.)?youtube\.com\/watch\?v=[\w-]+$/.test(trailer)) {
            return res.status(400).json({ message: "Invalid trailer URL, must be a valid YouTube URL" });
        }

        const insertQuery = `
            INSERT INTO public."Games" (title, description, company, published_at, platforms, trailer, created_by)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *
        `;
        const result = await getOne(insertQuery, [title, description, company, releaseDate, platforms, trailer, req.session.user.id]);
        res.status(201).json({...result });
    }
    catch (error) {
        console.error("Error adding game:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.patch("/api/games/:gameId", requireLogin, async (req, res) => {
    try {
        const gameId = Number(req.params.gameId);
        const { title, description, company, releaseDate, platforms, trailer } = req.body;

        if (!Number.isInteger(gameId) || gameId <= 0) {
            return res.status(400).json({ message: "Invalid game ID" });
        }
        if (!req.session.user.role || req.session.user.role !== "admin") {
            const game = await getOne("SELECT * FROM public.\"Games\" WHERE id = $1 AND created_by = $2", [gameId, req.session.user.id]);
            if (!game) {
                return res.status(403).json({ message: "You do not have permission to edit this game" });
            }
        }

        const updates = [];
        const values = [];
        let index = 1;

        if (title) {
            if (typeof title !== "string" || title.length > 255) {
                return res.status(400).json({ message: "Invalid title" });
            }
            updates.push(`title = $${index++}`);
            values.push(title);
        }
        if (description) {
            if (typeof description !== "string" || description.length > 1000) {
                return res.status(400).json({ message: "Invalid description" });
            }
            updates.push(`description = $${index++}`);
            values.push(description);
        }
        if (company) {
            if (typeof company !== "string" || company.length > 255) {
                return res.status(400).json({ message: "Invalid company" });
            }
            updates.push(`company = $${index++}`);
            values.push(company);
        }
        if (releaseDate) {
            if (isNaN(Date.parse(releaseDate))) {
                return res.status(400).json({ message: "Invalid release date" });
            }
            updates.push(`published_at = $${index++}`);
            values.push(releaseDate);
        }
        if (platforms) {
            if (!Array.isArray(platforms) || platforms.some(p => typeof p !== "string" || p.length > 100)) {
                return res.status(400).json({ message: "Invalid platforms" });
            }
            updates.push(`platforms = $${index++}`);
            values.push(platforms);
        }
        if (trailer) {
            if (typeof trailer !== "string" || !/^https?:\/\/(www\.)?youtube\.com\/watch\?v=[\w-]+$/.test(trailer)) {
                return res.status(400).json({ message: "Invalid trailer URL, must be a valid YouTube URL" });
            }
            updates.push(`trailer = $${index++}`);
            values.push(trailer);
        }

        if (updates.length === 0) {
            return res.status(400).json({ message: "No valid fields to update" });
        }

        const updateQuery = `UPDATE public."Games" SET ${updates.join(", ")} WHERE id = $${index} RETURNING *`;
        values.push(gameId);
        const updatedGame = await getOne(updateQuery, values);
        if (!updatedGame) {
            return res.status(404).json({ message: "Game not found" });
        }
        res.json(updatedGame);
    } catch (error) {
        console.error("Error updating game:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.get("/api/games/:gameId", async (req, res) => {
    try {
        const gameId = Number(req.params.gameId);
        if (!Number.isInteger(gameId) || gameId <= 0) {
            return res.status(400).json({ message: "Invalid game ID" });
        }
        const game = await getOne("SELECT * FROM public.\"Games\" WHERE id = $1", [gameId]);
        if (!game) {
            return res.status(404).json({ message: "Game not found" });
        }
        if (game.internal_status !== "public" && !(req.session.user && (req.session.user.role === "admin" || req.session.user.id == game.created_by))) {
            return res.status(403).json({ message: "You do not have permission to view this game." });
        }
        game.cover_splash = game.cover_splash ? true : false;

        const assets = await get("SELECT id, filename, filesize, type FROM public.\"gameAssets\" WHERE game_id = $1", [gameId]);    

        assets.forEach(asset => {
            asset.url = req.protocol + "://" + req.get("host") + `/api/games/${gameId}/images/${asset.id}.webp`;
        });

        res.json({ ...game, assets });
    } catch (error) {
        console.error("Error fetching game:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});


app.put("/api/games/:gameId/cover", requireLogin, express.raw({ type: 'image/*', limit: '10mb' }), async (req, res) => {
    try {
        const gameId = Number(req.params.gameId);
        if (!Number.isInteger(gameId) || gameId <= 0) {
            return res.status(400).json({ message: "Invalid game ID" });
        }
        
        if (!req.session.user.role || req.session.user.role !== "admin") {
            const game = await getOne("SELECT * FROM public.\"Games\" WHERE id = $1 AND created_by = $2", [gameId, req.session.user.id]);
            if (!game) {
                return res.status(403).json({ message: "You do not have permission to update this game's cover" });
            }
        }

        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
            return res.status(400).json({ error: 'No image bytes provided' });
        }

        // resize to 264x352 (t_cover_big)
        const webpBuffer = await sharp(req.body)
            .resize(264, 352)
            .webp({ quality: 80 })
            .toBuffer();

        const updateCount = await run("UPDATE public.\"Games\" SET cover_splash = $1 WHERE id = $2", [webpBuffer, gameId]);
        if (updateCount === 0) {
            return res.status(404).json({ message: "Game not found" });
        }
        res.status(204).send();

    } catch (error) {
        console.error("Error updating game cover:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.post("/api/games/:gameId/images", requireLogin, express.raw({ type: 'image/*', limit: '10mb' }), async (req, res) => {
    try {
        const gameId = Number(req.params.gameId);
        if (!Number.isInteger(gameId) || gameId <= 0) {
            return res.status(400).json({ message: "Invalid game ID" });
        }

        if (!req.session.user.role || req.session.user.role !== "admin") {
            const game = await getOne("SELECT * FROM public.\"Games\" WHERE id = $1 AND created_by = $2", [gameId, req.session.user.id]);
            if (!game) {
                return res.status(403).json({ message: "You do not have permission to add images to this game" });
            }
        }

        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
            return res.status(400).json({ error: 'No image bytes provided' });
        }


        // Resize image to Nx512 keep aspect ratio
        const resizedBuffer = await sharp(req.body)
            .resize({ width: null, height: 512, fit: 'inside' })
            .webp({ quality: 80 })
            .toBuffer();

        const insertQuery = `
            INSERT INTO public."gameAssets" (filename, filesize, type, game_id, blob)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *
        `;
        const filename = `game_${gameId}_${Date.now()}.webp`;
        const insertedAsset = await getOne(insertQuery, [filename, resizedBuffer.length, 'screenshots', gameId, resizedBuffer]);
        return res.status(201).json({ id: insertedAsset.id, filename: insertedAsset.filename });
    } catch (error) {
        console.error("Error adding game image:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});


// ASSETS LOADING

app.get("/api/games/:gameId/images/:imageId.webp", async (req, res) => {
    try {
        const gameId = Number(req.params.gameId);
        const imageId = Number(req.params.imageId);
        if (!Number.isInteger(gameId) || gameId <= 0 || !Number.isInteger(imageId) || imageId <= 0) {
            return res.status(400).json({ message: "Invalid game ID or image ID" });
        }

        const image = await getOne("SELECT blob, type FROM public.\"gameAssets\" WHERE id = $1 AND game_id = $2", [imageId, gameId]);
        if (!image) {
            return res.status(404).json({ message: "Image not found" });
        }
        res.setHeader("Content-Type", "image/webp");
        res.send(image.blob);
    } catch (error) {
        console.error("Error fetching game image:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});
app.get("/api/games/:gameId/cover.webp", async (req, res) => {
    try {
        const gameId = Number(req.params.gameId);
        if (!Number.isInteger(gameId) || gameId <= 0) {
            return res.status(400).json({ message: "Invalid game ID" });
        }

        const game = await getOne("SELECT cover_splash FROM public.\"Games\" WHERE id = $1", [gameId]);
        if (!game || !game.cover_splash) {
            return res.status(404).json({ message: "Cover image not found" });
        }
        res.setHeader("Content-Type", "image/webp");
        res.send(game.cover_splash);
    } catch (error) {
        console.error("Error fetching game cover:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});


// ==========================================
// 4. Admin Endpoints
// ==========================================

app.get("/api/admin/server-stats", requireAdmin, async (req, res) => {
    try {
        const userCount = await getOne("SELECT COUNT(*)::int AS count FROM users");
        const gameCount = await getOne("SELECT COUNT(*)::int AS count FROM public.\"Games\"");
        const gamePendingCount = await getOne("SELECT COUNT(*)::int AS count FROM public.\"Games\" WHERE internal_status = 'in_review'");
        const commentCount = await getOne("SELECT COUNT(*)::int AS count FROM public.\"GameComments\"");
        res.json({
            users: userCount.count,
            games: gameCount.count,
            pendingGames: gamePendingCount.count,
            comments: commentCount.count
        });
    }
    catch (error) {
        console.error("Error fetching server stats:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.get("/api/admin/games/pending", requireAdmin, async (req, res) => {
    try {
        const pendingGames = await get("SELECT * FROM public.\"Games\" WHERE internal_status = 'in_review'");
        // set cover_splash to true/false based on whether it exists
        pendingGames.forEach(game => {
            game.cover_splash = game.cover_splash ? true : false;
            game.cover = game.cover_splash ? req.protocol + '://' + req.get('host') + '/api/games/' + game.id + '/cover.webp' : null;
            game.game_type = 1;
        });
        res.json(pendingGames);
    }
    catch (error) {
        console.error("Error fetching pending games:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});
app.put("/api/admin/games/:gameId/status", requireAdmin, async (req, res) => {
    try {
        const gameId = Number(req.params.gameId);
        const { status } = req.body;
        if (!Number.isInteger(gameId) || gameId <= 0) {
            return res.status(400).json({ message: "Invalid game ID" });
        }
        if (!status) {
            return res.status(400).json({ message: "Status is required" });
        }
        await run("UPDATE public.\"Games\" SET internal_status = $1 WHERE id = $2", [status, gameId]);
        res.status(204).send();
    } catch (error) {
        console.error("Error updating game status:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});


app.get("/api/admin/users", requireAdmin, async (req, res) => {
    try {
        const users = await get("SELECT id, username, role, created_at, email, avatar IS NOT NULL AS has_avatar FROM users");
        users.forEach(user => {
            user.avatar_url = user.has_avatar ? req.protocol + '://' + req.get('host') + '/api/users/' + user.username + '/avatar.webp' : null;
        });
        res.json(users);
    } catch (error) {
        console.error("Error fetching users:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});
app.delete("/api/admin/users/:userId", requireAdmin, async (req, res) => {
    try {
        const userId = Number(req.params.userId);
        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({ message: "Invalid user ID" });
        }
        const deleteCount = await run("DELETE FROM users WHERE id = $1", [userId]);
        if (deleteCount === 0) {
            return res.status(404).json({ message: "User not found" });
        }
        res.status(204).send();
    } catch (error) {
        console.error("Error deleting user:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});