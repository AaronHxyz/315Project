# CMPT 315 Project - GameHub

This project uses a PostgreSQL database, to setup the database with sample users and game please run the `setup.sql` file inside your PostgreSQL database. This file will create all tables, relationships, enums and insert sample data into the database. If a table with the same name already exists, it will be dropped and recreated.

To run the project you will need to run two serparete consoles, one for the frontend and one for the backend. Copy the following commands in two different terminals to get started:


```bash
cd server && npm install && node --watch server.js
```
```bash
cd client && npm install && npm run dev
```
This will start both the backend and frontend servers in development mode with hot reloading enabled. You can access the frontend at `http://localhost:5173` and the backend at `http://localhost:3001`.


## Environement Variables

The backend server require some environment variables to be set in order to run properly. Create a `.env` file in the `server` directory and add the following variables, replace the values with your actual PostgreSQL database credentials and IGDB API credentials:/

```bash
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=password
POSTGRES_DB=gamehub

IGDB_CLIENT_ID=client_id
IGDB_CLIENT_SECRET=client_secret
```

