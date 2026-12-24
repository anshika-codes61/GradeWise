
from werkzeug.security import generate_password_hash, check_password_hash
import sqlite3
from flask import Flask, render_template, request, session, redirect, url_for

# session - Maintain identity of Login User
# redirect - Send the user on second or another URL
# url_for - Generate URL of Flask route

# Create Flask application
# Flask will search index.html in templates folder and sends HTML response to browser.
app = Flask(
    __name__,
    template_folder="../templates",
    static_folder="../static"
)

app.secret_key = "gradewise-local-development-key"


# Database connection
def get_db_connection():
    conn = sqlite3.connect("gradewise.db")#If Gradewise.db file doesn't exist, so SQLite will automatically create it.
    return conn



# Create users table
def create_users_table():
    conn = get_db_connection()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL
        )
    """)

    conn.commit()
    conn.close()


# Homepage route
@app.route("/")
def home():

    if "user_id" not in session:
        return redirect(url_for("login"))

    return render_template("index.html")

@app.after_request
def prevent_cache(response):

    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private"
    response.headers["Pragma"] = "no-cache"
    response.headers["Expires"] = "0"

    return response

'''- /register = Registration URL.
- methods = Allowed request methods.
- GET = Demands Registration page.
- POST = Sends Registration Page.'''


# Registration route
@app.route("/register", methods=["GET", "POST"])
def register():

    if request.method == "GET":
        return render_template("register.html")

    if request.method == "POST":

        name = request.form.get("name")
        email = request.form.get("email")
        password = request.form.get("password")

        if not name or not email or not password:
            return "Please fill all the fields!"

        hashed_password = generate_password_hash(password) #generate_password_hash() generates secure hash of password.
                                                            # at the time of Registration.

        conn = get_db_connection()

        try:
            conn.execute(
                "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
                (name, email, hashed_password)
            )

            conn.commit()

            return f"Welcome {name}! Your account has been created."

        except sqlite3.IntegrityError:
            return "This email is already registered!"

        finally:
            conn.close()


# Login route
@app.route("/login", methods=["GET", "POST"])
def login():

    if request.method == "GET":
        return render_template("login.html")

    if request.method == "POST":

        email = request.form.get("email")
        password = request.form.get("password")

        if not email or not password:
            return "Please fill all the fields!"

        conn = get_db_connection()

        user = conn.execute(
            "SELECT * FROM users WHERE email = ?",
            (email,)
        ).fetchone()
        #fetchone() retrieves record of matching email.

        conn.close()

        if user and check_password_hash(user[3], password):
            session["user_id"] = user[0]
            session["user_name"] = user[1]
            return redirect(url_for("home"))
        else:
            return "Invalid email or password!"


# Logout route
@app.route("/logout")
def logout():
    session.clear() #session.clear() removes all stored information of current session
    return redirect(url_for("login"))

# Run the application
if __name__ == "__main__":

    create_users_table()

    print("GradeWise database connected successfully!")

    app.run(debug=True)

# python backend/app.py is command se Flask ka development server start hua tha 
# Flask server system bna rha hai jisse server  browser ki request ko handle kar sake
# Browser ki request ko server tk pahunchane  ka kaam Flask krta hai