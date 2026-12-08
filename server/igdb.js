const IGDB_BASE_URL = "https://api.igdb.com/v4";
const TWITCH_TOKEN_URL = "https://id.twitch.tv/oauth2/token";

let accessToken = null;
let tokenExpiresAt = 0;

async function getAccessToken() {
    if (accessToken && Date.now() < tokenExpiresAt) {
        return accessToken;
    }

    const params = new URLSearchParams({ client_id: process.env.IGDB_CLIENT_ID, client_secret: process.env.IGDB_CLIENT_SECRET, grant_type: "client_credentials",});
    const response = await fetch(`${TWITCH_TOKEN_URL}?${params}`, {method: "POST",});

    if (!response.ok) {
        throw new Error("Failed to authenticate with Twitch");
    }

    const data = await response.json();

    accessToken = data.access_token;
    tokenExpiresAt = Date.now() + (data.expires_in - 60) * 1000;

    return accessToken;
}

async function searchGames(query) {
    const token = await getAccessToken();

    const safeQuery = query.replace(/\\/g, "\\\\").replace(/"/g, '\\"');

    const response = await fetch(`${IGDB_BASE_URL}/games`, {
        method: "POST",
        headers: {"Client-ID": process.env.IGDB_CLIENT_ID, "Authorization": `Bearer ${token}`, "Content-Type": "text/plain",},
        body: `search "${safeQuery}"; fields name, summary, first_release_date, rating, cover.url, genres.name; limit 10;`,});

    if (!response.ok) {
        throw new Error("Failed to authenticate with Twitch");
    }

    return await response.json();
}

async function getGamesByID(id) {
    const token = await getAccessToken();

    const response = await fetch(`${IGDB_BASE_URL}/games`, {
        method: "POST", 
        headers: {"Client-ID": process.env.IGDB_CLIENT_ID,  "Authorization": `Bearer ${token}`, "Content-Type": "text/plain",},
        body: `
            fields
                name,
                summary,
                first_release_date,
                cover.url,
                screenshots.url,
                videos.video_id,
                genres.name,
                platforms.name,
                involved_companies.developer,
                involved_companies.company.name;
            where id = ${id};
            limit 1;
        `,
    });

    if (!response.ok) {
        throw new Error("Failed to retrieve game from IGDB");
    }

    const games = await response.json();
    return games[0] || null;

}

async function getFeaturedGames(filter) {
    const token = await getAccessToken();

    const now = Math.floor(Date.now() / 1000);
    const year = now - (365 * 24 * 60 * 60);

    let conditions = `cover != null & first_release_date != null & first_release_date < ${now}`;

    let sort;

    if (filter === "new") {
        conditions += ` & first_release_date > ${year}`;
        sort = "first_release_date desc";
    } else if (filter === "trending") {
        conditions += ` & total_rating_count >= 50`;
        sort = "total_rating_count desc";
    } else {
        throw new Error("Invalid featured games filter");
    }

    const query = `fields name, first_release_date, cover.url, genres.name, rating, rating_count, total_rating, total_rating_count; where ${conditions}; sort ${sort}; limit 10;`;

    const response = await fetch(`${IGDB_BASE_URL}/games`, {
        method: "POST",
        headers: {
            "Client-ID": process.env.IGDB_CLIENT_ID,
            "Authorization": `Bearer ${token}`,
            "Content-Type": "text/plain",
        },
        body: query,
    });

    if (!response.ok) {
        throw new Error("Failed to retrieve featured games from IGDB");
    }

    const games = await response.json();

    return games.map(game => ({
        id: game.id,
        title: game.name,
        cover: game.cover?.url
            ? `https:${game.cover.url.replace("t_thumb", "t_cover_big")}`
            : "",
        publishedAt: game.first_release_date || 0,
        genres: game.genres?.map(genre => genre.name) || [],
        rating: game.rating || null,
        ratingCount: game.rating_count || 0,
        totalRating: game.total_rating || null,
        totalRatingCount: game.total_rating_count || 0,
    }));
        
}

async function getBrowseGames(page = 1, filter = "", sort = "newest") {
    const token = await getAccessToken();
    const now = Math.floor(Date.now() / 1000);
    const yearAgo = now - (365 * 24 * 60 * 60);
    const limit = 30;
    const offset = (page - 1) * limit;

    let conditions = [
        "cover != null",
        "first_release_date != null",
        `first_release_date < ${now}`
    ];

    const headers = {
        "Client-ID": process.env.IGDB_CLIENT_ID,
        "Authorization": `Bearer ${token}`,
        "Content-Type": "text/plain"
    };

    if (filter === "new" || filter === "new,trending") {
        conditions.push(`first_release_date > ${yearAgo}`);
    }

    if (filter === "trending" || filter === "new,trending") {
        conditions.push("total_rating_count >= 50");
    }

    const whereClause = `where ${conditions.join(" & ")}`;

    const sortOptions = {
        newest: "first_release_date desc",
        oldest: "first_release_date asc",
        az: "name asc",
        za: "name desc",
        popular: "total_rating_count desc"
    };

    const sortOrder = sortOptions[sort] || sortOptions.newest;

    const response = await fetch(`${IGDB_BASE_URL}/games`, {
        method: "POST",
        headers,
        body: `
            fields
                name,
                first_release_date,
                cover.url,
                genres.name,
                rating,
                rating_count,
                total_rating,
                total_rating_count;
            ${whereClause};
            sort ${sortOrder};
            limit ${limit};
            offset ${offset};
        `,
    });

    if (!response.ok) {
        throw new Error("Failed to retrieve Browse games from IGDB");
    }

    const games = await response.json();

    const countResponse = await fetch(`${IGDB_BASE_URL}/games/count`, {method: "POST", headers, body: `${whereClause};`});

    if (!countResponse.ok) {
        throw new Error("Failed to retrieve Browse game count from IGDB");
    }

    const countData = await countResponse.json();

    const mappedGames = games.map(game => {
        let flags = 0;

        if (game.first_release_date > yearAgo) flags |= 1 << 0;
        if (game.total_rating_count >= 50) flags |= 1 << 1;

        return {
            id: game.id,
            title: game.name,
            cover: game.cover?.url
                ? `https:${game.cover.url.replace("t_thumb", "t_cover_big")}`
                : "",
            publishedAt: game.first_release_date || 0,
            genres: game.genres?.map(genre => genre.name) || [],
            rating: game.rating ?? null,
            ratingCount: game.rating_count ?? 0,
            totalRating: game.total_rating ?? null,
            totalRatingCount: game.total_rating_count ?? 0,
            flags,
        };
    });

    return {games: mappedGames, total: countData.count};
}

async function fetchGamesByIds(ids) {
    const token = await getAccessToken();

    const response = await fetch(`${IGDB_BASE_URL}/games`, {
        method: "POST", 
        headers: {"Client-ID": process.env.IGDB_CLIENT_ID,  "Authorization": `Bearer ${token}`, "Content-Type": "text/plain",},
        body: `
            fields
                name,
                cover.url,
                screenshots.url;
            where id = (${ids.join(",")});
            limit ${ids.length};
        `,
    });

    if (!response.ok) {
        throw new Error("Failed to retrieve game from IGDB");
    }

    const games = await response.json();
    return games || [];

}

module.exports = { searchGames, getGamesByID, fetchGamesByIds, getFeaturedGames, getBrowseGames };
