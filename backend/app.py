
from werkzeug.security import generate_password_hash, check_password_hash
import sqlite3
from flask import Flask, render_template, request, session, redirect, url_for, jsonify

import os # Handles folders and file paths
import uuid # Helps to give unique file name to each uploaded photo, so that the name of photos of two students may not collide
from werkzeug.utils import secure_filename # filename ko safe banane mein help karega.

# session - Maintain identity of Login User
# redirect - Send the user on second or another URL
# url_for - Generate URL of Flask route
# JSON - It is a format through which Flask shares Python data to Javascript

# Create Flask application
# Flask will search index.html in templates folder and sends HTML response to browser.
app = Flask(
    __name__,
    template_folder="../templates",
    static_folder="../static"
)

app.secret_key = "gradewise-local-development-key"

# Profile photo upload folder
PROFILE_PHOTO_FOLDER = os.path.join( # creates path of uploads/profile_photos
    app.static_folder, # gives the path of static folder 
    "uploads",
    "profile_photos"
)

# Allowed image formats
ALLOWED_PROFILE_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}

def allowed_profile_file(filename):
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower()
        in ALLOWED_PROFILE_EXTENSIONS
    )

# Database connection
def get_db_connection():
    conn = sqlite3.connect("gradewise.db")#If Gradewise.db file doesn't exist, so SQLite will automatically create it.
    conn.execute("PRAGMA foreign_keys = ON") # Giving instructions to SQLite to enforce Foreign key rules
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

# Add profile photo column to existing users table
def add_profile_photo_column():

    conn = get_db_connection()

    # Check existing columns in users table
    columns = conn.execute(
        "PRAGMA table_info(users)"
    ).fetchall()

    column_names = [column[1] for column in columns]

    # Add profile_photo only if it does not exist
    if "profile_photo" not in column_names:

        conn.execute("""
            ALTER TABLE users
            ADD COLUMN profile_photo TEXT
        """)

    conn.commit()
    conn.close()

def create_semesters_table():

    conn = get_db_connection()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS semesters (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            user_id INTEGER NOT NULL,

            semester_number INTEGER NOT NULL
            CHECK (semester_number BETWEEN 1 AND 6),

            FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE,

            UNIQUE (user_id, semester_number)
        )
    """)

    

    conn.commit()
    conn.close()


# Select semester for logged-in student
@app.route("/select-semester", methods=["POST"])
def select_semester():

    if "user_id" not in session:
        return jsonify({"error": "Please login first!"}), 401

    semester_number = request.form.get("semester_number")

    if not semester_number:
        return jsonify({"error": "Please select a semester!"}), 400

    try:
        semester_number = int(semester_number)

        if semester_number < 1 or semester_number > 6:
            return jsonify({"error": "Invalid semester number!"}), 400

    except ValueError:
        return jsonify({"error": "Invalid semester number!"}), 400

    conn = get_db_connection()

    conn.execute(
        """
        INSERT OR IGNORE INTO semesters
        (user_id, semester_number)
        VALUES (?, ?)
        """,
        (session["user_id"], semester_number)
    )

    semester = conn.execute(
        """
        SELECT id FROM semesters
        WHERE user_id = ? AND semester_number = ?
        """,
        (session["user_id"], semester_number)
    ).fetchone()

    conn.commit()
    conn.close()

    # Store selected semester in session
    session["semester_id"] = semester[0]
    session["semester_number"] = semester_number


    return jsonify({
        "message": "Semester selected successfully!",
        "semester_id": semester[0],
        "semester_number": semester_number
    })


# Create subjects table

def create_subjects_table():

    conn = get_db_connection()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS subjects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            subject_name TEXT NOT NULL,
            subject_code TEXT NOT NULL,
            credits INTEGER NOT NULL,

            FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE,

            UNIQUE (user_id, subject_code)
        )
    """)

    # Check existing columns
    columns = conn.execute( # These three lines (Database se subjects table ke saare columns ki information laati hain.)
        "PRAGMA table_info(subjects)"
    ).fetchall()

    column_names = [column[1] for column in columns] # Un columns ke names ki list banati hai.

    # Add semester_id only if it doesn't exist
    if "semester_id" not in column_names:

        conn.execute("""
            ALTER TABLE subjects
            ADD COLUMN semester_id INTEGER
            REFERENCES semesters(id)
            ON DELETE CASCADE
        """)

    conn.commit()
    conn.close()


def create_marks_table():
    conn = get_db_connection()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS marks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            subject_id INTEGER NOT NULL,
            internal_marks REAL NOT NULL,
            internal_max REAL NOT NULL,
            external_marks REAL NOT NULL,
            external_max REAL NOT NULL,

            FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE,

            FOREIGN KEY (subject_id)
            REFERENCES subjects(id)
            ON DELETE CASCADE,

            UNIQUE (user_id, subject_id)
        )
    """)
    conn.commit()
    conn.close()
  


# Homepage route

@app.route("/")
def home():

    # If student is already logged in
    if "user_id" in session:
        return redirect(url_for("dashboard"))

    # Otherwise show public landing page
    return render_template("landing.html")


@app.route("/dashboard")
def dashboard():

    if "user_id" not in session:
        return redirect(url_for("home"))

    conn = get_db_connection()

    user = conn.execute(
        "SELECT profile_photo FROM users WHERE id = ?",
        (session["user_id"],)
    ).fetchone()

    conn.close()

    profile_photo = user[0] if user else None

    return render_template(
        "index.html",
        profile_photo=profile_photo
    )

@app.route("/semester-dashboard")
def semester_dashboard():

    if "user_id" not in session:
        return redirect(url_for("home"))

    if "semester_id" not in session:
        return redirect(url_for("dashboard"))

    conn = get_db_connection()

    user = conn.execute(
        "SELECT profile_photo FROM users WHERE id = ?",
        (session["user_id"],)
    ).fetchone()

    conn.close()

    profile_photo = user[0] if user else None

    return render_template(
        "semester_dashboard.html",
        profile_photo=profile_photo
    )


# Fetch subjects of logged-in student

@app.route("/get-subjects")
def get_subjects():

    if "user_id" not in session:
        return redirect(url_for("login"))

    if "semester_id" not in session:
        return jsonify({"error": "Please select a semester first!"}), 400

    conn = get_db_connection()

    subjects = conn.execute(
        """
        SELECT * FROM subjects
        WHERE user_id = ? AND semester_id = ?
        """,
        (session["user_id"], session["semester_id"])
    ).fetchall()

    conn.close()

    return jsonify([
        {
            "id": subject[0],
            "user_id": subject[1],
            "name": subject[2],
            "code": subject[3],
            "credits": subject[4]
        }
        for subject in subjects
    ])

# Add subject for logged-in student

@app.route("/add-subject", methods=["POST"])
def add_subject():

    if "user_id" not in session:
        return redirect(url_for("login"))

    if "semester_id" not in session:
        return "Please select a semester first!"

    name = request.form.get("name")
    code = request.form.get("code")
    credits = request.form.get("credits")

    if not name or not code or not credits:
        return "Please fill all fields!"

    try:
        credits = int(credits)

        if credits < 1:
            return "Credits must be at least 1!"

    except ValueError:
        return "Invalid credits value!"

    conn = get_db_connection()

    try:
        conn.execute(
            """
            INSERT INTO subjects
            (user_id, subject_name, subject_code, credits, semester_id)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                session["user_id"],
                name,
                code,
                credits,
                session["semester_id"]
            )
        )

        conn.commit()

        return "Subject added successfully!"

    except sqlite3.IntegrityError:
        return "This subject code already exists!"

    finally:
        conn.close()

@app.route("/update-subject", methods=["POST"])
def update_subject():

    if "user_id" not in session:
        return "Please login first!", 401

    if "semester_id" not in session:
        return "Please select a semester first!", 400

    subject_id = request.form.get("subject_id")
    name = request.form.get("name")
    code = request.form.get("code")
    credits = request.form.get("credits")

    if not all([subject_id, name, code, credits]):
        return "Please fill all fields!", 400

    name = name.strip()
    code = code.strip()

    if not name or not code:
        return "Subject name and code cannot be empty!", 400

    try:
        subject_id = int(subject_id)
        credits = int(credits)

        if credits < 1:
            return "Credits must be at least 1!", 400

    except ValueError:
        return "Invalid subject details!", 400

    conn = get_db_connection()

    try:
        result = conn.execute(
            """
            UPDATE subjects
            SET subject_name = ?,
                subject_code = ?,
                credits = ?
            WHERE id = ?
            AND user_id = ?
            AND semester_id = ?
            """,
            (
                name,
                code,
                credits,
                subject_id,
                session["user_id"],
                session["semester_id"]
            )
        )

        if result.rowcount == 0:
            return "Subject not found!", 404

        conn.commit()

        return "Subject updated successfully!"

    except sqlite3.IntegrityError:
        return "This subject code already exists!", 409

    finally:
        conn.close()

@app.route("/move-subject", methods=["POST"])
def move_subject():

    if "user_id" not in session:
        return "Please login first!", 401

    if "semester_id" not in session:
        return "Please select a semester first!", 400

    subject_id = request.form.get("subject_id")
    target_semester = request.form.get("target_semester")

    if not subject_id or not target_semester:
        return "Please provide subject and target semester!", 400

    try:
        subject_id = int(subject_id)
        target_semester = int(target_semester)

        if target_semester < 1 or target_semester > 6:
            return "Invalid semester number!", 400

    except ValueError:
        return "Invalid details!", 400

    if target_semester == session["semester_number"]:
        return "Subject is already in this semester!", 400

    conn = get_db_connection()

    try:

        # Check whether subject belongs to logged-in user
        subject = conn.execute(
            """
            SELECT id FROM subjects
            WHERE id = ?
            AND user_id = ?
            AND semester_id = ?
            """,
            (
                subject_id,
                session["user_id"],
                session["semester_id"]
            )
        ).fetchone()

        if subject is None:
            return "Subject not found!", 404

        # Create target semester if it does not exist
        conn.execute(
            """
            INSERT OR IGNORE INTO semesters
            (user_id, semester_number)
            VALUES (?, ?)
            """,
            (session["user_id"], target_semester)
        )

        target = conn.execute(
            """
            SELECT id FROM semesters
            WHERE user_id = ?
            AND semester_number = ?
            """,
            (session["user_id"], target_semester)
        ).fetchone()

        # Move subject to target semester
        conn.execute(
            """
            UPDATE subjects
            SET semester_id = ?
            WHERE id = ?
            AND user_id = ?
            """,
            (
                target[0],
                subject_id,
                session["user_id"]
            )
        )

        conn.commit()

        return "Subject moved successfully!"

    except sqlite3.IntegrityError:
        return "This subject code already exists in your account!", 409

    finally:
        conn.close()                 


@app.route("/add-marks", methods=["POST"])
def add_marks():

    if "user_id" not in session:
        return "Please login first!", 401

    subject_id = request.form.get("subject_id")
    internal_marks = request.form.get("internal_marks")
    internal_max = request.form.get("internal_max")
    external_marks = request.form.get("external_marks")
    external_max = request.form.get("external_max")

    if not all([subject_id, internal_marks, internal_max,
                external_marks, external_max]):
        return "Please fill all fields!", 400

    
    try:
        subject_id = int(subject_id)

        internal_marks = float(internal_marks)
        internal_max = float(internal_max)

        external_marks = float(external_marks)
        external_max = float(external_max)

        if min(internal_marks, internal_max,
               external_marks, external_max) < 0:
            return "Marks cannot be negative!", 400

        if internal_max <= 0 or external_max <= 0:
            return "Maximum marks must be greater than zero!", 400

        if internal_marks > internal_max:
            return "Internal marks cannot exceed maximum marks!", 400

        if external_marks > external_max:
            return "External marks cannot exceed maximum marks!", 400

    except ValueError:
        return "Invalid marks or subject ID!", 400

    
    conn = get_db_connection()

    subject = conn.execute(
        """
        SELECT id FROM subjects
        WHERE id = ? AND user_id = ?
        """,
        (subject_id, session["user_id"])
    ).fetchone()

    if subject is None:
        conn.close()
        return "Subject not found!", 404

    try:
        conn.execute(
            """
            INSERT INTO marks (
                user_id, subject_id,
                internal_marks, internal_max,
                external_marks, external_max
            )
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                session["user_id"],
                subject_id,
                internal_marks,
                internal_max,
                external_marks,
                external_max
            )
        )

        conn.commit()
        return "Marks saved successfully!"

    except sqlite3.IntegrityError:
        return "Marks already exist for this subject!", 409

    finally:
        conn.close()

def calculate_grade(percentage):

    if percentage >= 91:
        return "O", 10

    elif percentage >= 81:
        return "A+", 9

    elif percentage >= 71:
        return "A", 8

    elif percentage >= 61:
        return "B+", 7

    elif percentage >= 51:
        return "B", 6

    elif percentage >= 41:
        return "C", 5

    else:
        return "F", 0

@app.route("/update-marks", methods=["POST"])
def update_marks():

    if "user_id" not in session:
        return "Please login first!", 401

    mark_id = request.form.get("mark_id")
    subject_id = request.form.get("subject_id")
    internal_marks = request.form.get("internal_marks")
    internal_max = request.form.get("internal_max")
    external_marks = request.form.get("external_marks")
    external_max = request.form.get("external_max")

    if not all([mark_id, subject_id, internal_marks, internal_max,
                external_marks, external_max]):
        return "Please fill all fields!", 400

    try:
        mark_id = int(mark_id)
        subject_id = int(subject_id)

        internal_marks = float(internal_marks)
        internal_max = float(internal_max)
        external_marks = float(external_marks)
        external_max = float(external_max)

        if min(internal_marks, internal_max,
               external_marks, external_max) < 0:
            return "Marks cannot be negative!", 400

        if internal_max <= 0 or external_max <= 0:
            return "Maximum marks must be greater than zero!", 400

        if internal_marks > internal_max:
            return "Internal marks cannot exceed maximum marks!", 400

        if external_marks > external_max:
            return "External marks cannot exceed maximum marks!", 400

    except ValueError:
        return "Invalid input!", 400

    conn = get_db_connection()

    try:
        result = conn.execute(
            """
            UPDATE marks
            SET subject_id = ?,
                internal_marks = ?,
                internal_max = ?,
                external_marks = ?,
                external_max = ?
            WHERE id = ? AND user_id = ?
            AND EXISTS (
                SELECT 1 FROM subjects
                WHERE subjects.id = ?
                AND subjects.user_id = ?
                AND subjects.semester_id = ?
            )
            """,
            (
                subject_id,
                internal_marks,
                internal_max,
                external_marks,
                external_max,
                mark_id,
                session["user_id"],
                subject_id,
                session["user_id"],
                session["semester_id"]
            )
        )

        if result.rowcount == 0:
            return "Marks record or subject not found!", 404

        conn.commit()
        return "Marks updated successfully!"

    except sqlite3.IntegrityError:
        return "Marks already exist for this subject!", 409

    finally:
        conn.close()



@app.route("/get-marks")
def get_marks():

    if "user_id" not in session:
        return jsonify({"error": "Please login first!"}), 401

    if "semester_id" not in session:
        return jsonify({"error": "Please select a semester first!"}), 400

    conn = get_db_connection()

    marks = conn.execute(
        """
        SELECT
            marks.id,
            marks.subject_id,
            subjects.subject_name,
            subjects.subject_code,
            subjects.credits,
            marks.internal_marks,
            marks.internal_max,
            marks.external_marks,
            marks.external_max

        FROM marks

        JOIN subjects
        ON marks.subject_id = subjects.id

        WHERE marks.user_id = ?
        AND subjects.semester_id = ?
        """,
        (session["user_id"], session["semester_id"])
    ).fetchall()

    conn.close()

    result = []

    for record in marks:

        total_marks = record[5] + record[7]
        total_max = record[6] + record[8]

        percentage = (total_marks / total_max) * 100

        grade, grade_point = calculate_grade(percentage)

        credit_points = record[4] * grade_point

        result.append({

            "id": record[0],
            "subject_id": record[1],
            "subject": record[2],
            "code": record[3],
            "credits": record[4],

            "internal_marks": record[5],
            "internal_max": record[6],

            "external_marks": record[7],
            "external_max": record[8],

            "total_marks": total_marks,
            "total_max": total_max,

            "percentage": round(percentage, 2),

            "grade": grade,
            "grade_point": grade_point,

            "credit_points": credit_points

        })

    return jsonify(result)


@app.route("/get-sgpa")
def get_sgpa():

    if "user_id" not in session:
        return jsonify({"error": "Please login first!"}), 401

    if "semester_id" not in session:
        return jsonify({"error": "Please select a semester first!"}), 400

    conn = get_db_connection()

    records = conn.execute(
        """
        SELECT
            subjects.credits,
            marks.internal_marks,
            marks.internal_max,
            marks.external_marks,
            marks.external_max

        FROM marks

        JOIN subjects
        ON marks.subject_id = subjects.id

        WHERE marks.user_id = ?
        AND subjects.semester_id = ?
        """,
        (session["user_id"], session["semester_id"])
    ).fetchall()

    conn.close()

    total_credits = 0
    total_credit_points = 0

    for record in records:

        credits = record[0]

        total_marks = record[1] + record[3]
        total_max = record[2] + record[4]

        percentage = (total_marks / total_max) * 100

        grade, grade_point = calculate_grade(percentage)

        credit_points = credits * grade_point

        total_credits += credits
        total_credit_points += credit_points

    if total_credits == 0:
        sgpa = 0
    else:
        sgpa = total_credit_points / total_credits

    return jsonify({

        "total_credits": total_credits,

        "total_credit_points": total_credit_points,

        "sgpa": round(sgpa, 2)

    })


@app.route("/get-percentage")
def get_percentage():

    if "user_id" not in session:
        return jsonify({"error": "Please login first!"}), 401

    if "semester_id" not in session:
        return jsonify({"error": "Please select a semester first!"}), 400

    conn = get_db_connection()

    records = conn.execute(
        """
        SELECT
            SUM(m.internal_marks + m.external_marks) AS obtained_marks,
            SUM(m.internal_max + m.external_max) AS maximum_marks
        FROM subjects s
        INNER JOIN marks m
            ON s.id = m.subject_id
            AND s.user_id = m.user_id
        WHERE s.user_id = ?
        AND s.semester_id = ?
        """,
        (session["user_id"], session["semester_id"])
    ).fetchone()

    conn.close()

    obtained_marks = records[0]
    maximum_marks = records[1]
    if obtained_marks is None or maximum_marks is None or maximum_marks <= 0:
        return jsonify({
            "ready": False,
            "message": "Enter marks to calculate percentage."
        })

    percentage = (obtained_marks / maximum_marks) * 100

    return jsonify({
        "ready": True,
        "percentage": round(percentage, 2),
        "obtained_marks": obtained_marks,
        "maximum_marks": maximum_marks
    })




@app.route("/get-overall-cgpa")
def get_overall_cgpa():

    if "user_id" not in session:
        return jsonify({"error": "Please login first!"}), 401

    conn = get_db_connection()

    # Check whether all 6 semesters have complete data
    semester_status = conn.execute(
        """
        SELECT
            semesters.semester_number,
            COUNT(subjects.id) AS total_subjects,
            COUNT(marks.id) AS marked_subjects

        FROM semesters

        LEFT JOIN subjects
        ON subjects.semester_id = semesters.id
        AND subjects.user_id = semesters.user_id

        LEFT JOIN marks
        ON marks.subject_id = subjects.id
        AND marks.user_id = semesters.user_id

        WHERE semesters.user_id = ?
        AND semesters.semester_number BETWEEN 1 AND 6

        GROUP BY semesters.id, semesters.semester_number
        ORDER BY semesters.semester_number
        """,
        (session["user_id"],)
    ).fetchall()

    # Check all six semesters
    if len(semester_status) != 6:
        conn.close()
        return jsonify({
            "ready": False,
            "message": "Complete all six semesters first."
        })

    # Check every semester has subjects and marks
    for semester in semester_status:

        total_subjects = semester[1]
        marked_subjects = semester[2]

        if total_subjects == 0 or total_subjects != marked_subjects:

            conn.close()
            return jsonify({
                "ready": False,
                "message": "Please add subjects and marks for all six semesters first."
            })

    # Fetch marks for overall CGPA calculation
    records = conn.execute(
        """
        SELECT
            subjects.credits,
            marks.internal_marks,
            marks.internal_max,
            marks.external_marks,
            marks.external_max

        FROM marks

        JOIN subjects
        ON marks.subject_id = subjects.id

        JOIN semesters
        ON subjects.semester_id = semesters.id

        WHERE marks.user_id = ?
        AND subjects.user_id = ?
        AND semesters.user_id = ?
        AND semesters.semester_number BETWEEN 1 AND 6
        """,
        (
            session["user_id"],
            session["user_id"],
            session["user_id"]
        )
    ).fetchall()

    conn.close()

    total_credits = 0
    total_credit_points = 0

    for record in records:

        credits = record[0]

        total_marks = record[1] + record[3]
        total_max = record[2] + record[4]

        percentage = (total_marks / total_max) * 100

        grade, grade_point = calculate_grade(percentage)

        credit_points = credits * grade_point

        total_credits += credits
        total_credit_points += credit_points

    if total_credits == 0:
        overall_cgpa = 0
    else:
        overall_cgpa = total_credit_points / total_credits

    return jsonify({

        "ready": True,

        "total_semesters": 6,

        "total_credits": total_credits,

        "total_credit_points": total_credit_points,

        "overall_cgpa": round(overall_cgpa, 2)

    })


# Delete subject of logged-in student
@app.route("/delete-subject", methods=["POST"])
def delete_subject():

    if "user_id" not in session:
        return "Please login first!", 401

    if "semester_id" not in session:
        return "Please select a semester first!", 400

    subject_id = request.form.get("subject_id")

    if not subject_id:
        return "Subject ID is required!", 400

    try:
        subject_id = int(subject_id)
    except ValueError:
        return "Invalid subject ID!", 400

    conn = get_db_connection()

    try:
        cursor = conn.execute(
            """
            DELETE FROM subjects
            WHERE id = ?
            AND user_id = ?
            AND semester_id = ?
            """,
            (
                subject_id,
                session["user_id"],
                session["semester_id"]
            )
        )

        conn.commit()

        if cursor.rowcount == 0:
            return "Subject not found!", 404

        return "Subject deleted successfully!"

    finally:
        conn.close()
        
@app.route("/delete-marks", methods=["POST"])
def delete_marks():

    if "user_id" not in session:
        return "Please login first!", 401

    mark_id = request.form.get("mark_id")

    if not mark_id:
        return "Marks ID is required!", 400

    conn = get_db_connection()

    cursor = conn.execute(
        """
        DELETE FROM marks
        WHERE id = ? AND user_id = ?
        """,
        (mark_id, session["user_id"])
    )

    conn.commit()

    if cursor.rowcount == 0:
        conn.close()
        return "Marks record not found!", 404

    conn.close()

    return "Marks deleted successfully!"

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


# Registration Route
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

        hashed_password = generate_password_hash(password)

        conn = get_db_connection()

        try:
            cursor = conn.execute(
                "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
                (name, email, hashed_password)
            )

            conn.commit()

            session["user_id"] = cursor.lastrowid # Gets the ID of the newly created student account and stores it in the session.
            session["user_name"] = name # Stores the student's name in the session.

            return redirect(url_for("dashboard")) # Automatically takes the newly registered student to their dashboard.
                                                  #Why cursor.lastrowid? 
                                                  #When SQLite inserts a new user, it generates a unique ID. lastrowid gives us that newly generated ID.
             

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


@app.route("/upload-profile-photo", methods=["POST"])
def upload_profile_photo():

    # Check whether student is logged in
    if "user_id" not in session:
        return jsonify({
            "success": False,
            "message": "Please login first."
        }), 401

    # Check whether a photo was selected
    if "profile_photo" not in request.files:
        return jsonify({
            "success": False,
            "message": "No photo selected."
        }), 400

    photo = request.files["profile_photo"]

    if photo.filename == "":
        return jsonify({
            "success": False,
            "message": "No photo selected."
        }), 400

    # Check allowed file extension
    if not allowed_profile_file(photo.filename):
        return jsonify({
            "success": False,
            "message": "Only PNG, JPG, JPEG and WEBP images are allowed."
        }), 400

    # Generate a unique filename
    extension = secure_filename(photo.filename).rsplit(".", 1)[1].lower()
    filename = f"user_{session['user_id']}_{uuid.uuid4().hex}.{extension}"

    # Save photo inside profile_photos folder
    photo_path = os.path.join(PROFILE_PHOTO_FOLDER, filename)
    photo.save(photo_path)

    # Save photo path in the logged-in student's database record
    relative_path = f"uploads/profile_photos/{filename}"

    conn = get_db_connection()

    conn.execute(
        "UPDATE users SET profile_photo = ? WHERE id = ?",
        (relative_path, session["user_id"])
    )

    conn.commit()
    conn.close()

    return jsonify({
        "success": True,
        "message": "Profile photo uploaded successfully.",
        "photo_url": url_for("static", filename=relative_path)
    })


# Logout route
@app.route("/logout")
def logout():
    session.clear() #session.clear() removes all stored information of current session
    return redirect(url_for("home"))

# Run the application
if __name__ == "__main__":

    create_users_table()
    add_profile_photo_column()
    create_semesters_table()
    create_subjects_table()
    create_marks_table()

    print("GradeWise database connected successfully!")

    app.run(debug=True)

# python backend/app.py is command se Flask ka development server start hua tha 
# Flask server system bna rha hai jisse server  browser ki request ko handle kar sake
# Browser ki request ko server tk pahunchane  ka kaam Flask krta hai
# @app.route('/') connects URL to Python fn