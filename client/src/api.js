export const API_BASE_URL = "http://localhost:3001/api";

export async function login(username, password) {
    const response = await fetch(`${API_BASE_URL}/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
        credentials: "include",
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Login failed");
    }
    return true;
}

export async function logout() {
    const response = await fetch(`${API_BASE_URL}/logout`, {
        method: "POST",
        credentials: "include",
    });

    if (!response.ok) {
        throw new Error("Logout failed");
    }
}
export async function signup(username, email, password) {
    const response = await fetch(`${API_BASE_URL}/register`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, email, password }),
        credentials: "include",
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Registration failed");
    }
    return true;
}

export async function searchIGDBgames(query) {
    const response = await fetch(`${API_BASE_URL}/igdb/search?q=${encodeURIComponent(query)}`);

    if (!response.ok) {
        throw new Error("Failed to search for games");
    }

    return await response.json();
}

export async function getIGDBgame(id) {
    const response = await fetch(`${API_BASE_URL}/igdb/games/${id}`);

    if (!response.ok) {
        throw new Error("Failed to search for games");
    }

    return await response.json();
}

export async function getFeaturedGames(filter){
    const response = await fetch(`${API_BASE_URL}/v1/games/featured/${filter}`);

    if (!response.ok) {
        throw new Error("Failed to search for games");
    }
    
    return await response.json();    
}

export async function getBrowseGames(page = 1, filter = "", sort = "newest") {
    const params = new URLSearchParams({
        page: page,
        filter: filter,
        sort: sort
    });

    const response = await fetch(
        `${API_BASE_URL}/v1/games/browse?${params.toString()}`,
        {
            credentials: "include"
        }
    );

    if (!response.ok) {
        const errorText = await response.text();

        console.error("Browse API status:", response.status);
        console.error("Browse API response:", errorText);

        throw new Error(`Browse request failed: ${response.status}`);
    }

    return await response.json();
}
export async function getMe(){
    const response = await fetch(`${API_BASE_URL}/me`, {
        method: "GET",
        credentials: "include",
    });
    if (!response.ok) {
        const errorData = await response.json();
        console.error("Error fetching user data:", errorData.message || "Unknown error");
        return;
    }
    return await response.json();
}


export async function getUserByHandle(handle) {
    const response = await fetch(`${API_BASE_URL}/users/${handle}`, {
        method: "GET",
        credentials: "include",
    });
    if (!response.ok) {
        const errorData = await response.json();
        console.error("Error fetching user data:", errorData.message || "Unknown error");
        return;
    }
    return await response.json();
}

export async function fetchSavedGameUser(handle) {
    const response = await fetch(`${API_BASE_URL}/users/${handle}/games`, {
        method: "GET",
        credentials: "include",
    });
    if (!response.ok) {
        const errorData = await response.json();
        console.error("Error fetching user's saved games:", errorData.message || "Unknown error");
        return;
    }
    return await response.json();
}

export async function updateSavedGame(gameId, isLocal, saveType, saved){
    const method = saved ? "PUT" : "DELETE";
    const response = await fetch(`${API_BASE_URL}/users/@me/games/${saveType}/${isLocal ? "1" : "0"}-${gameId}`, {
        method: method,
        credentials: "include",
    });
    return response.ok;
}

export async function call(endpoint, method = "GET", body = null) {
    const options = {
        method,
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
    };
    if (body) {
        options.body = JSON.stringify(body);
    }
    const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Request failed");
    }
    if (response.status === 204) {
        return null; // No content to return
    }
    return await response.json();
}
export async function callRaw(endpoint, options){
    const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Request failed");
    }
    return response;
}
