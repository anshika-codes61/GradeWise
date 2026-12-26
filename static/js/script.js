
// Get HTML elements
const subjectForm = document.getElementById("subjectForm");
const subjectTableBody = document.getElementById("subjectTableBody");

// Load previously saved subjects
let subjects = [];


// Function to save subjects
function saveSubjects() {

    localStorage.setItem("gradeWiseSubjects", JSON.stringify(subjects));
}

async function loadSubjects() { /*function ko asynchronous banata hai, taaki server se response aane ka wait kar sake. */
    const response = await fetch("/get-subjects"); /*fetch("/get-subjects") — Flask ke /get-subjects route se data mangta hai. */

    subjects = await response.json(); /*await response.json() — server ke JSON response ko JavaScript data mein convert karta hai. */

    displaySubjects();
}




// Function to display subjects
function displaySubjects() {

    subjectTableBody.innerHTML = "";
    
    // Update Marks Management subject dropdown
const marksSubjectDropdown = document.getElementById("marksSubject");

marksSubjectDropdown.innerHTML = '<option value="">Choose Subject</option>';

subjects.forEach(function(subject) {
    const option = document.createElement("option");

    option.value = subject.code;
    option.textContent = subject.name;

    marksSubjectDropdown.appendChild(option);
});

    document.getElementById("totalSubjects").textContent = subjects.length;

    subjects.forEach(function(subject, index) {

        const newRow = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = subject.name;

        const codeCell = document.createElement("td");
        codeCell.textContent = subject.code;

        const creditsCell = document.createElement("td");
        creditsCell.textContent = subject.credits;

        const actionCell = document.createElement("td");

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";
        deleteButton.type = "button";

        
        deleteButton.addEventListener("click", async function() {

    const response = await fetch("/delete-subject", {

        method: "POST",

        headers: {
            "Content-Type": "application/x-www-form-urlencoded"
        },

        body: new URLSearchParams({
            subject_id: subject.id
        })

    });

    const result = await response.text();

    if (result !== "Subject deleted successfully!") {
        alert(result);
        return;
    }

    await loadSubjects();

    alert("Subject deleted successfully!");

});

        actionCell.appendChild(deleteButton);

        newRow.appendChild(nameCell);
        newRow.appendChild(codeCell);
        newRow.appendChild(creditsCell);
        newRow.appendChild(actionCell);

        subjectTableBody.appendChild(newRow);

    });

}

// Handle form submission
subjectForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const subjectName = document.getElementById("subjectName").value.trim();
    const subjectCode = document.getElementById("subjectCode").value.trim();
    const subjectCredits = Number(document.getElementById("subjectCredits").value);


    // Validate subject information
    if (subjectName === "" || subjectCode === "") {
        alert("Please fill in all subject details.");
        return;
    }

    if (!Number.isInteger(subjectCredits) || subjectCredits < 1) {
        alert("Credits must be a positive whole number.");
        return;
    }


    // Send subject data to Flask
    const response = await fetch("/add-subject", {

        method: "POST",

        headers: {
            "Content-Type": "application/x-www-form-urlencoded"
        },

        body: new URLSearchParams({ /* Converting Form data in request format */
            name: subjectName,
            code: subjectCode,
            credits: subjectCredits
        })

    });


    // Get response from Flask
    const result = await response.text(); /* To read Flask response */


    if (result !== "Subject added successfully!") {
        alert(result);
        return;
    }


    // Clear form
    subjectForm.reset();


    // Load updated subjects from database
    await loadSubjects(); /* To bring updated list from database */

    console.log("Subject saved successfully!");
    alert("Subject added successfully!");

});
// Display saved subjects when page loads
displaySubjects();

// Get Marks Management elements
const marksForm = document.getElementById("marksForm");
const marksTableBody = document.getElementById("marksTableBody");


// Store marks received from the backend
let marksRecords = [];

// Load marks from Flask backend
async function loadMarks() {
    const response = await fetch("/get-marks");

    marksRecords = await response.json();

    displayMarks();
}

async function loadSGPA() {

    const response = await fetch("/get-sgpa");

    const data = await response.json();

    if (!response.ok) {
        alert(data.error);
        return;
    }

    const sgpaValue = document.getElementById("sgpaValue");

    sgpaValue.textContent = data.sgpa.toFixed(2); // - calculated SGPA access karta hai and - .toFixed(2) SGPA ko 2 decimal places mein show karta hai.
    }

// Function to display marks

function displayMarks() {

    marksTableBody.innerHTML = "";

    marksRecords.forEach(function(record) {

        const newRow = document.createElement("tr");

        const subjectCell = document.createElement("td");
        subjectCell.textContent = record.subject;

        const internalCell = document.createElement("td");
        internalCell.textContent =
            record.internal_marks + "/" + record.internal_max;

        const externalCell = document.createElement("td");
        externalCell.textContent =
            record.external_marks + "/" + record.external_max;

        const totalCell = document.createElement("td");
        totalCell.textContent =
            record.total_marks + "/" + record.total_max;

        const gradeCell = document.createElement("td");
        gradeCell.textContent = record.grade;

        const gradePointCell = document.createElement("td");
        gradePointCell.textContent = record.grade_point;

        const creditsCell = document.createElement("td");
        creditsCell.textContent = record.credits;

        const creditPointsCell = document.createElement("td");
        creditPointsCell.textContent = record.credit_points;

        const actionCell = document.createElement("td");

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";
        deleteButton.type = "button";

        deleteButton.addEventListener("click", async function() {

            const response = await fetch("/delete-marks", {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: new URLSearchParams({
                    mark_id: record.id
                })
            });

            const result = await response.text();

            if (!response.ok) {
                alert(result);
                return;
            }

            await loadMarks();
            alert("Marks deleted successfully!");
        });

        actionCell.appendChild(deleteButton);

        newRow.appendChild(subjectCell);
        newRow.appendChild(internalCell);
        newRow.appendChild(externalCell);
        newRow.appendChild(totalCell);
        newRow.appendChild(gradeCell);
        newRow.appendChild(gradePointCell);
        newRow.appendChild(creditsCell);
        newRow.appendChild(creditPointsCell);
        newRow.appendChild(actionCell);

        marksTableBody.appendChild(newRow);
    });
}

// Display saved marks when page loads
loadMarks();

// Handle Marks Form Submission

marksForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    // Get entered values
    const subjectCode = document.getElementById("marksSubject").value;
    const selectedSubject = subjects.find(function(subject) {
        return subject.code === subjectCode;
});

if (!selectedSubject) {
    alert("Please select a valid subject.");
    return;
}

    const internalMarks = Number(document.getElementById("internalMarks").value);
    const internalMax = Number(document.getElementById("internalMax").value);

    const externalMarks = Number(document.getElementById("externalMarks").value);
    const externalMax = Number(document.getElementById("externalMax").value);

    // Validate marks
    if (!subjectCode) {
        alert("Please select a subject.");
        return;
    }

    if (internalMax <= 0 || externalMax <= 0) {
        alert("Maximum marks must be greater than zero.");
        return;
    }

    if (
        internalMarks < 0 ||
        externalMarks < 0 ||
        internalMarks > internalMax ||
        externalMarks > externalMax
    ) {
        alert("Obtained marks cannot exceed maximum marks.");
        return;
    }

    

    // Send marks to Flask backend
    const response = await fetch("/add-marks", {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
            subject_id: selectedSubject.id,
            internal_marks: internalMarks,
            internal_max: internalMax,
            external_marks: externalMarks,
            external_max: externalMax
        })
    });

    const result = await response.text();

    if (!response.ok) {
        alert(result);
        return;
    }

    // Reload marks from database
    await loadMarks();

    // Clear form
    marksForm.reset();

    alert("Marks saved successfully!");

});

loadSubjects();
loadSGPA();