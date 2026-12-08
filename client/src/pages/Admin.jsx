// All Admin pages
import "/src/assets/css/index.css";
import { useState, useEffect } from 'react'
import { GameGrid } from "/src/components/GameCard/GameGrid";
import { useSearchParams, Link } from 'react-router-dom';
import { call } from "../api";
import blankIcon from "../assets/blankIcon.png";
import "./Admin.css";

export function AdminHome({user}){
    if (!user || user.role !== "admin") {
        return (
            <div className="container">
                <h1>Access Denied</h1>
                <p>You do not have permission to access this page.</p>
            </div>
        );
    }

    const [stats, setStats] = useState({
        users: "...",
        games: "...",
        pendingGames: "...",
        comments: "...",
    });

    useEffect(() => {
        async function fetchStats() {
            try {
                const userCount = await call("/admin/server-stats", "GET");
                setStats(userCount);
            } catch (error) {
                console.error("Error fetching admin stats:", error);
            }
        };

        fetchStats();
    }, []);

    return (
        <div className="container">
            <h1>Welcome Admin!</h1>
            <p>There are <strong>{stats.games}</strong> published games with <strong>{stats.comments}</strong> comments combined.</p>
            <p><strong>{stats.pendingGames}</strong> games need to be reviewed.</p>
            <p>The platform has <strong>{stats.users}</strong> registered users.</p>

            <h1>Game Management</h1>
            <Link className="btn btn-secondary" to="/admin/manage">Manage Games</Link>
            <h1>User Management</h1>
            <Link className="btn btn-secondary" to="/admin/users">Manage Users</Link>
        </div>
    )
}

export function AdminManage(){

    const [games, setGames] = useState([]);
    useEffect(() => {
        async function fetchPendingGames() {
            try {
                const pendingGames = await call("/admin/games/pending", "GET");
                setGames(pendingGames);
            } catch (error) {
                console.error("Error fetching pending games:", error);
            }
        };

        fetchPendingGames();
    }, []);
    

    function updateSortForm(sort){
        // Update the URL with the new sort order
        let params = new URLSearchParams(window.location.search);
        params.set('sort', sort);
        window.history.replaceState({}, '', `${window.location.pathname}?${params}`);
        setSort(sort);
    }

    const [searchParams] = useSearchParams();
    const [sort, setSort] = useState(searchParams.get('sort') || 'newest');

    const sortedGames = [...games].sort((a, b) => {
        switch (sort) {
            case 'oldest':
                return new Date(a.created_at) - new Date(b.created_at);
            case 'az':
                return a.title.localeCompare(b.title);
            case 'za':
                return b.title.localeCompare(a.title);
            case 'newest':
            default:
                return new Date(b.created_at) - new Date(a.created_at);
        }
    });

    useEffect(() => {
        // Update the filter state when the URL changes
        document.getElementById('serverSort').value = searchParams.get('sort') || 'newest';

        // For now, set an admin flag just to trigger admin controls on other page
        sessionStorage.setItem('admin', 'true');
    }, [searchParams]);

    return (

        <div className="container">

            <h1>Pending Review Games</h1>
            <div className="browse-filters">
                <div className="filter">
                    <p>Sort by:</p>
                    <select className="browse-filter" id="serverSort" onChange={(event)=>updateSortForm(event.target.value)}>
                        <option value="newest">Newest</option>
                        <option value="oldest">Oldest</option>
                        <option value="az">A-Z</option>
                        <option value="za">Z-A</option>
                    </select>
                </div>
            </div>

            <GameGrid games={sortedGames} hasLimit={false}/>

        </div>
    )
}

export function AdminManageUsers(){

    const [users, setUsers] = useState([]);
    async function fetchUsers() {
        try {
            const users = await call("/admin/users", "GET");
            setUsers(users);
        } catch (error) {
            console.error("Error fetching users:", error);
        }
    };

    useEffect(() => {
        
        fetchUsers();
    }, []);

    async function deleteUser(userId) {
        if (!window.confirm("Are you sure you want to delete this user? This action cannot be undone.")) {
            return;
        }
        try {
            const response = await call(`/admin/users/${userId}`, "DELETE");
            alert(`User deleted successfully.`);
            // Refresh the user list
            fetchUsers();
        }
        catch (error) {
            console.error("Error deleting user:", error);
            alert("Failed to delete user.");
        }
    }

    return (
        <div className="container">
            <h1>Manage Users</h1>
            <div className="user-list">
                {users.map(user => (
                    <AdminUserObject user={user} onDelete={deleteUser} />
                ))}
                {users.length === 0 && (
                    <p>Loading...</p>
                )}
            </div>
        </div>
    );
}

export function AdminGameManage({ game, setGame }) {

    async function setStatus(newStatus){
        try {
            const response = await call(`/admin/games/${game.id}/status`, "PUT", { status: newStatus });
            alert(`Game status updated to ${newStatus}`);
            game.internal_status = newStatus;
            setGame({ ...game });
        } catch (error) {
            console.error("Error updating game status:", error);
            alert("Failed to update game status.");
        }
    }


    if (game.internal_status == "in_review"){
        return (
            <div className="admin-controls">
                <button onClick={()=>setStatus("public")} className="btn btn-sm btn-success">APPROVE</button>
                <button onClick={()=>setStatus("denied")} className="btn btn-sm btn-danger">REJECT</button>
            </div>
        )
    }
    if (game.internal_status == "denied"){
        return (
            <div className="admin-controls">
                <button onClick={()=>setStatus("public")} className="btn btn-sm btn-success">APPROVE</button>
            </div>
        )
    }
    if (game.internal_status == "public"){
        return (
            <div className="admin-controls">
                <button onClick={()=>setStatus("private")} className="btn btn-sm btn-danger">MAKE PRIVATE</button>
            </div>
        )
    }
    if (game.internal_status == "private"){
        return (
            <div className="admin-controls">
                <button onClick={()=>setStatus("public")} className="btn btn-sm btn-success">MAKE PUBLIC</button>
            </div>
        )
    }
    return (
        <div className="admin-controls">
            <p>Unknown status: {game.internal_status}</p>
        </div>
    )
}

function AdminUserObject({ user, onDelete }) {
    const avatar = user.has_avatar ? user.avatar_url : blankIcon;
    return (
        <div className="admin-user-object">
            <img src={avatar} alt={`${user.username}'s avatar`} className="admin-user-avatar" />
            <div className="admin-user-info">
                <h3>{user.username} ({user.role})</h3>
                <p>{user.email}</p>
            </div>
            <div className="admin-user-manage">
                <Link to={`/profile/${user.username}`} className="btn btn-sm btn-primary">View Profile</Link>
                <button className="btn btn-sm btn-danger" onClick={() => onDelete(user.id)}>Delete User</button>
            </div>
        </div>
    )
}

export default { AdminHome, AdminManage, AdminGameManage, AdminManageUsers };