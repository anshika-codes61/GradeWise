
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

// Get Marks Management elements
const marksForm = document.getElementById("marksForm");
const marksTableBody = document.getElementById("marksTableBody");

// Load previously saved marks
let marksRecords = JSON.parse(localStorage.getItem("gradeWiseMarks")) || [];

// Function to save marks
function saveMarks() {
    localStorage.setItem("gradeWiseMarks", JSON.stringify(marksRecords));
}

// Function to display marks
function displayMarks() {

    marksTableBody.innerHTML = "";

    marksRecords.forEach(function(record, index) {

        const newRow = document.createElement("tr");

        const subjectCell = document.createElement("td");
        subjectCell.textContent = record.subjectName;

        const internalCell = document.createElement("td");
        internalCell.textContent = record.internalMarks + "/" + record.internalMax;

        const externalCell = document.createElement("td");
        externalCell.textContent = record.externalMarks + "/" + record.externalMax;

        const totalCell = document.createElement("td");
        totalCell.textContent = record.totalMarks + "/" + record.totalMax;

        const actionCell = document.createElement("td");
        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";
        deleteButton.type = "button";

        deleteButton.addEventListener("click", function() {
            marksRecords.splice(index, 1);
            saveMarks();
            displayMarks();
        });

        actionCell.appendChild(deleteButton);

        newRow.appendChild(subjectCell);
        newRow.appendChild(internalCell);
        newRow.appendChild(externalCell);
        newRow.appendChild(totalCell);
        newRow.appendChild(actionCell);

        marksTableBody.appendChild(newRow);
    });
}

// Display saved marks when page loads
displayMarks();

// Handle Marks Form Submission

marksForm.addEventListener("submit", function(event) {

    event.preventDefault();

    // Get entered values
    const subjectCode = document.getElementById("marksSubject").value;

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

    // Find selected subject
    const selectedSubject = subjects.find(function(subject) {
        return subject.code === subjectCode;
    });

    // Prevent duplicate marks records
    const alreadyExists = marksRecords.some(function(record) {
        return record.subjectCode === subjectCode;
    });

    if (alreadyExists) {
        alert("Marks for this subject have already been added.");
        return;
    }

    // Calculate total marks
    const totalMarks = internalMarks + externalMarks;
    const totalMax = internalMax + externalMax;

    // Create marks record
    const newRecord = {
        subjectCode: subjectCode,
        subjectName: selectedSubject.name,
        internalMarks: internalMarks,
        internalMax: internalMax,
        externalMarks: externalMarks,
        externalMax: externalMax,
        totalMarks: totalMarks,
        totalMax: totalMax
    };

    // Save and display marks
    marksRecords.push(newRecord);

    saveMarks();
    displayMarks();

    // Clear form
    marksForm.reset();

    alert("Marks saved successfully!");
});