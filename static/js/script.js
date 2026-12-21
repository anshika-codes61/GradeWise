
// Get HTML elements
const subjectForm = document.getElementById("subjectForm");
const subjectTableBody = document.getElementById("subjectTableBody");

// Load previously saved subjects
let subjects = JSON.parse(localStorage.getItem("gradeWiseSubjects")) || [];


// Function to save subjects
function saveSubjects() {

    localStorage.setItem("gradeWiseSubjects", JSON.stringify(subjects));

}


// Function to display subjects
function displaySubjects() {

    subjectTableBody.innerHTML = "";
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

        deleteButton.addEventListener("click", function() {

            subjects.splice(index, 1);

            saveSubjects();

            displaySubjects();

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
subjectForm.addEventListener("submit", function(event) {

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

// Check for duplicate subject code

const duplicateSubject = subjects.some(function(subject) {
    return subject.code.toLowerCase() === subjectCode.toLowerCase();
});

if (duplicateSubject) {
    alert("This subject code already exists!");
    return;
}

    // Create subject object
    const newSubject = {
        name: subjectName,
        code: subjectCode,
        credits: subjectCredits
    };

    // Add subject to array
    subjects.push(newSubject);

    // Save and display subjects
    saveSubjects();
    displaySubjects();

    // Clear form
    subjectForm.reset();

});


// Display saved subjects when page loads
displaySubjects();
