
// Get HTML elements
const subjectForm = document.getElementById("subjectForm");
const subjectTableBody = document.getElementById("subjectTableBody");

// Load previously saved subjects
let subjects = [];
let editingMarkId = null;
let editingSubjectId = null;


// Function to save subjects
function saveSubjects() {

    localStorage.setItem("gradeWiseSubjects", JSON.stringify(subjects));
}

async function loadSubjects() { /*function ko asynchronous banata hai, taaki server se response aane ka wait kar sake. */
    const response = await fetch("/get-subjects"); /*fetch("/get-subjects") — Flask ke /get-subjects route se data mangta hai. */

    subjects = await response.json(); /*await response.json() — server ke JSON response ko JavaScript data mein convert karta hai. */

    displaySubjects();
    // Update total subjects in Academic Reports
document.getElementById("reportSubjectCount").textContent =
    subjects.length;
    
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
    // Calculate total credits of current semester
const totalCredits = subjects.reduce(function(total, subject) {
    return total + Number(subject.credits);
}, 0);

document.getElementById("totalCredits").textContent = totalCredits;

    subjects.forEach(function(subject, index) {

        const newRow = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = subject.name;

        const codeCell = document.createElement("td");
        codeCell.textContent = subject.code;

        const creditsCell = document.createElement("td");
        creditsCell.textContent = subject.credits;

        const actionCell = document.createElement("td");
        actionCell.className = "action-cell";

        // Create Edit button
const editButton = document.createElement("button");

editButton.textContent = "Edit";
editButton.className = "edit-btn";
editButton.type = "button";

editButton.addEventListener("click", function() {

    editingSubjectId = subject.id;

    document.getElementById("subjectName").value = subject.name;
    document.getElementById("subjectCode").value = subject.code;
    document.getElementById("subjectCredits").value = subject.credits;

    document.getElementById("subjectSubmitBtn").textContent = "Update Subject";

    document.getElementById("cancelSubjectEditBtn").hidden = false;

}); 

// Create Move button
const moveButton = document.createElement("button");

moveButton.textContent = "Move";
moveButton.className = "move-btn";
moveButton.type = "button";


moveButton.addEventListener("click", function() {

    // Show custom semester input modal
    showGWModal(
        "Move Subject",
        `Enter the semester number (1 to 6) where you want to move ${subject.name}.`,
        "info"
    );

    const modalBody = document.getElementById("gwModalBody");
    modalBody.innerHTML = `
        <input
            type="number"
            id="targetSemesterInput"
            min="1"
            max="6"
            placeholder="Enter semester number (1-6)"
        >
    `;

    setGWModalActions([

        {
            text: "Cancel",
            action: function() {
                modalBody.innerHTML = "";
                closeGWModal();
            }
        },

        {
            text: "Continue",
            action: async function() {

                const targetSemester = document
                    .getElementById("targetSemesterInput")
                    .value.trim();

                
if (targetSemester === "") {

    document.getElementById("gwModalMessage").textContent =
        "Please enter a semester number before continuing.";

    document.getElementById("targetSemesterInput").focus();

    return;
}


                const semesterNumber = Number(targetSemester);

                
if (
    !Number.isInteger(semesterNumber) ||
    semesterNumber < 1 ||
    semesterNumber > 6
) {

    document.getElementById("gwModalMessage").textContent =
        "Please enter a valid semester number from 1 to 6.";

    document.getElementById("targetSemesterInput").focus();

    return;
}


                modalBody.innerHTML = "";

                closeGWModal();

                const confirmMove = await showGWConfirm(
                    "Confirm Subject Move?",
                    `Are you sure you want to move ${subject.name} to Semester ${semesterNumber}?`
                );

                if (!confirmMove) {
                    return;
                }

                const response = await fetch("/move-subject", {

                    method: "POST",

                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded"
                    },

                    body: new URLSearchParams({
                        subject_id: subject.id,
                        target_semester: semesterNumber
                    })

                });

                const result = await response.text();

                if (!response.ok) {

                    showGWModal(
                        "Unable to Move Subject",
                        result,
                        "error"
                    );

                    setGWModalActions([
                        { text: "OK", action: closeGWModal }
                    ]);

                    return;
                }

                await loadSubjects();
                await loadMarks();
                await loadSGPA();
                await loadPercentage();

                showGWModal(
                    "Subject Moved",
                    result,
                    "success"
                );

                setGWModalActions([
                    { text: "OK", action: closeGWModal }
                ]);

            }
        }

    ]);

});

    
        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";
        deleteButton.type = "button";

        
   deleteButton.addEventListener("click", async function() {

    // Ask for confirmation using GradeWise custom modal
    const confirmDelete = await showGWConfirm(
        "Delete Subject?",
        `Are you sure you want to delete ${subject.name}? Its marks will also be deleted.`
    );

    // Stop if user cancels
    if (!confirmDelete) {
        return;
    }

    // Send delete request to Flask backend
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

    // Show error if deletion fails
    if (result !== "Subject deleted successfully!") {

        showGWModal(
            "Unable to Delete Subject",
            result,
            "error"
        );

        setGWModalActions([
            {
                text: "OK",
                action: closeGWModal
            }
        ]);

        return;
    }

    // Refresh subject, marks and SGPA data
    await loadSubjects();
    await loadMarks();
    await loadPercentage();
    await loadSGPA();

    // Show success message
    showGWModal(
        "Subject Deleted",
        "Subject deleted successfully!",
        "success"
    );

    setGWModalActions([
        {
            text: "OK",
            action: closeGWModal
        }
    ]);

});
        actionCell.appendChild(editButton);
        actionCell.appendChild(moveButton);
        actionCell.appendChild(deleteButton);

        newRow.appendChild(nameCell);
        newRow.appendChild(codeCell);
        newRow.appendChild(creditsCell);
        newRow.appendChild(actionCell);

        subjectTableBody.appendChild(newRow);

    });
}



// Handle form submission
// Handle Subject Add / Update
subjectForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const subjectName = document.getElementById("subjectName").value.trim();
    const subjectCode = document.getElementById("subjectCode").value.trim();
    const subjectCredits = Number(document.getElementById("subjectCredits").value);

    // Validation: Empty fields
    if (subjectName === "" || subjectCode === "") {

        showGWModal(
            "Missing Details",
            "Please fill in all subject details.",
            "warning"
        );

        setGWModalActions([
            { text: "OK", action: closeGWModal }
        ]);

        return;
    }

    // Validation: Credits
    if (!Number.isInteger(subjectCredits) || subjectCredits < 1) {

        showGWModal(
            "Invalid Credits",
            "Credits must be a positive whole number.",
            "warning"
        );

        setGWModalActions([
            { text: "OK", action: closeGWModal }
        ]);

        return;
    }

    const isUpdating = editingSubjectId !== null;

    // Decide Add or Update
    const url = isUpdating
        ? "/update-subject"
        : "/add-subject";

    const formData = {
        name: subjectName,
        code: subjectCode,
        credits: subjectCredits
    };

    if (isUpdating) {
        formData.subject_id = editingSubjectId;
    }

    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams(formData)
    });

    const result = await response.text();

    if (!response.ok) {

        showGWModal(
            "Unable to Save Subject",
            result,
            "error"
        );

        setGWModalActions([
            { text: "OK", action: closeGWModal }
        ]);

        return;
    }

    // Refresh data
    await loadSubjects();
    await loadPercentage();
    await loadMarks();
    await loadSGPA();

    // Reset form
    subjectForm.reset();
    editingSubjectId = null;

    document.getElementById("subjectSubmitBtn").textContent = "Add Subject";
    document.getElementById("cancelSubjectEditBtn").hidden = true;

    // Success popup
    showGWModal(
        isUpdating ? "Subject Updated" : "Subject Added",
        result,
        "success"
    );

    setGWModalActions([
        { text: "OK", action: closeGWModal }
    ]);

});

const cancelSubjectEditBtn = document.getElementById("cancelSubjectEditBtn");

cancelSubjectEditBtn.addEventListener("click", function() {

    // Clear all subject form fields
    subjectForm.reset();

    // Exit editing mode
    editingSubjectId = null; // JavaScript dobara Add Subject mode mein aa jayega.

    // Restore Add Subject button
    document.getElementById("subjectSubmitBtn").textContent = "Add Subject";

    // Hide Cancel Edit button
    cancelSubjectEditBtn.hidden = true;

});

// Display saved subjects when page loads
displaySubjects();

// Get Marks Management elements
const marksForm = document.getElementById("marksForm");
const marksTableBody = document.getElementById("marksTableBody");


// Store marks received from the backend
let marksRecords = [];

// Load marks from Flask backend
async function loadMarks() { // Ye asynchronous function hai. Iska kaam server se marks lana hai.
    const response = await fetch("/get-marks"); // Yahan browser Flask backend ke /get-marks route ko request bhejta hai.

    marksRecords = await response.json(); // Backend se aaya JSON data JavaScript object/array mein convert hota hai.

    displayMarks();
    renderPerformanceChart(); // Create Graphs
}

async function loadSGPA() {

    const response = await fetch("/get-sgpa");

    const data = await response.json();

    
if (!response.ok) {

    showGWModal(
        "Unable to Load SGPA",
        data.error || "Something went wrong while loading SGPA.",
        "error"
    );

    setGWModalActions([
        { text: "OK", action: closeGWModal }
    ]);

    return;
}

    const sgpaValue = document.getElementById("sgpaValue");

    sgpaValue.textContent = data.sgpa.toFixed(2); // - calculated SGPA access karta hai and - .toFixed(2) SGPA ko 2 decimal places mein show karta hai.
    // Update SGPA in Academic Reports
document.getElementById("reportSGPA").textContent =
    data.sgpa.toFixed(2);
    await loadOverallCGPA();
}


async function loadPercentage() {

    const response = await fetch("/get-percentage");

    const data = await response.json();

    const percentageValue = document.getElementById("percentageValue");
    const percentageMessage = document.getElementById("percentageMessage");

    if (!response.ok) {

        percentageValue.textContent = "--%";

        percentageMessage.textContent =
            data.error || "Unable to load percentage.";

        return;
    }

    if (!data.ready) {

        percentageValue.textContent = "--%";

        percentageMessage.textContent = data.message;

        return;
    }

    percentageValue.textContent = data.percentage.toFixed(2) + "%";

    percentageMessage.textContent =
        `${data.obtained_marks} out of ${data.maximum_marks} marks`;
}


// Load Overall CGPA (Only Semester 6 Dashboard)
async function loadOverallCGPA() {

    const overallCgpaValue =
        document.getElementById("overallCgpaValue");

    const overallCgpaMessage =
        document.getElementById("overallCgpaMessage");

    // Stop if this is not Semester 6 dashboard
    if (!overallCgpaValue || !overallCgpaMessage) {
        return;
    }

    try {

        const response = await fetch("/get-overall-cgpa");

        const data = await response.json();

        if (!response.ok) {

            overallCgpaValue.textContent = "--";

            overallCgpaMessage.textContent =
                data.error || "Unable to load Overall CGPA.";

            return;
        }

        // If all six semesters are incomplete
        if (!data.ready) {

            overallCgpaValue.textContent = "--";

            overallCgpaMessage.textContent =
                data.message;

            return;
        }

        // If all six semesters are complete
        overallCgpaValue.textContent =
            Number(data.overall_cgpa).toFixed(2);

        overallCgpaMessage.textContent =
            "Your overall academic performance";

    } catch (error) {

        console.error("Overall CGPA Error:", error);

        overallCgpaValue.textContent = "--";

        overallCgpaMessage.textContent =
            "Unable to load Overall CGPA.";

    }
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

        const editButton = document.createElement("button");

editButton.textContent = "Edit";
editButton.className = "edit-btn";
editButton.type = "button";

editButton.addEventListener("click", function() {

    editingMarkId = record.id;

    document.getElementById("marksSubject").value = record.subject_id;
    document.getElementById("internalMarks").value = record.internal_marks;
    document.getElementById("internalMax").value = record.internal_max;
    document.getElementById("externalMarks").value = record.external_marks;
    document.getElementById("externalMax").value = record.external_max;

    document.getElementById("saveMarksBtn").textContent = "Update Marks";

    document.getElementById("cancelEditBtn").style.display = "inline-block";

});

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";
        deleteButton.type = "button";

        deleteButton.addEventListener("click", async function() {

    // Ask for confirmation
    const confirmDelete = await showGWConfirm(
        "Delete Marks?",
        `Are you sure you want to delete marks for ${record.subject}?`
    );

    // Stop if user cancels
    if (!confirmDelete) {
        return;
    }

    // Send delete request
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

    // Show error
    if (!response.ok) {

        showGWModal(
            "Unable to Delete Marks",
            result,
            "error"
        );

        setGWModalActions([
            {
                text: "OK",
                action: closeGWModal
            }
        ]);

        return;
    }

    // Refresh marks and SGPA
    await loadMarks();
    await loadSGPA();
    await loadPercentage();
    

    // Show success message
    showGWModal(
        "Marks Deleted",
        "Marks deleted successfully!",
        "success"
    );

    setGWModalActions([
        {
            text: "OK",
            action: closeGWModal
        }
    ]);

});

        actionCell.appendChild(editButton);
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


// Handle Marks Add / Update

marksForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const subjectCode = document.getElementById("marksSubject").value;

    // Validation: Subject selection
    if (!subjectCode) {

        showGWModal(
            "Subject Required",
            "Please select a subject.",
            "warning"
        );

        setGWModalActions([
            { text: "OK", action: closeGWModal }
        ]);

        return;
    }

    const selectedSubject = subjects.find(function(subject) {
        return subject.code === subjectCode;
    });

    if (!selectedSubject) {

        showGWModal(
            "Invalid Subject",
            "Please select a valid subject.",
            "warning"
        );

        setGWModalActions([
            { text: "OK", action: closeGWModal }
        ]);

        return;
    }

    const internalMarks = Number(document.getElementById("internalMarks").value);
    const internalMax = Number(document.getElementById("internalMax").value);

    const externalMarks = Number(document.getElementById("externalMarks").value);
    const externalMax = Number(document.getElementById("externalMax").value);

    // Validation: Maximum marks
    if (internalMax <= 0 || externalMax <= 0) {

        showGWModal(
            "Invalid Maximum Marks",
            "Maximum marks must be greater than zero.",
            "warning"
        );

        setGWModalActions([
            { text: "OK", action: closeGWModal }
        ]);

        return;
    }

    // Validation: Obtained marks
    if (
        internalMarks < 0 ||
        externalMarks < 0 ||
        internalMarks > internalMax ||
        externalMarks > externalMax
    ) {

        showGWModal(
            "Invalid Marks",
            "Obtained marks cannot exceed maximum marks.",
            "warning"
        );

        setGWModalActions([
            { text: "OK", action: closeGWModal }
        ]);

        return;
    }

    const isUpdating = editingMarkId !== null;

    // Decide Add or Update
    const url = isUpdating
        ? "/update-marks"
        : "/add-marks";

    const formData = {
        subject_id: selectedSubject.id,
        internal_marks: internalMarks,
        internal_max: internalMax,
        external_marks: externalMarks,
        external_max: externalMax
    };

    if (isUpdating) {
        formData.mark_id = editingMarkId;
    }

    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams(formData)
    });

    const result = await response.text();

    if (!response.ok) {

        showGWModal(
            "Unable to Save Marks",
            result,
            "error"
        );

        setGWModalActions([
            { text: "OK", action: closeGWModal }
        ]);

        return;
    }

    // Refresh data
    await loadMarks();
    await loadSGPA();
    await loadPercentage();

    // Reset form
    marksForm.reset();
    editingMarkId = null;

    document.getElementById("saveMarksBtn").textContent = "Save Marks";
    document.getElementById("cancelEditBtn").style.display = "none";

    // Success popup
    showGWModal(
        isUpdating ? "Marks Updated" : "Marks Added",
        result,
        "success"
    );

    setGWModalActions([
        { text: "OK", action: closeGWModal }
    ]);

});

document.getElementById("cancelEditBtn").addEventListener("click", function() {

    marksForm.reset();

    editingMarkId = null;

    document.getElementById("saveMarksBtn").textContent = "Save Marks";

    document.getElementById("cancelEditBtn").style.display = "none";

});

loadSubjects();
loadSGPA();
loadPercentage();
// Select Semester


async function selectSemester(semesterNumber) {

    const response = await fetch("/select-semester", {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
            semester_number: semesterNumber
        })
    });

    const result = await response.json();

    if (!response.ok) {

    showGWModal(
        "Unable to Select Semester",
        result.error || "Unable to select semester.",
        "error"
    );

    setGWModalActions([
        { text: "OK", action: closeGWModal }
    ]);

    return;
}

    // Open the selected semester dashboard
    window.location.href = "/semester-dashboard"; // Ye browser ko naye dashboard URL par le jaati hai.
}


function renderPerformanceChart() {

    const chart = document.getElementById("performanceChart");

    // Clear previous graph
    chart.innerHTML = "";

    // Show message when no marks are available
    if (!marksRecords || marksRecords.length === 0) {

        chart.innerHTML = `
            <div class="chart-placeholder">
                <span>📊</span>
                <h3>Your performance graph will appear here</h3>
                <p>Enter subject marks to see your academic performance.</p>
            </div>
        `;

        return;
    }

    // Create one bar for each subject
    marksRecords.forEach(function(record) { // forEach() array ke har record par ek-ek baar function execute karta hai.

        const gradePoint = Number(record.grade_point); // Database se grade point retrieve hota hai aur Number() usko numerical value mein convert karta hai.

        if (!Number.isFinite(gradePoint)) {
            return;
        }

        const barItem = document.createElement("div");
        barItem.className = "performance-bar-item"; // ek subject ke complete graph item ko arrange karega.

        const value = document.createElement("span");
        value.className = "performance-bar-value";// bar ke upar grade point show karega.
        value.textContent = gradePoint;

        const barTrack = document.createElement("div");
        barTrack.className = "performance-bar-track";// bar ke peeche background track banayega.

        const bar = document.createElement("div"); // JavaScript dynamically ek naya HTML div create karta hai.
        bar.className = "performance-bar"; // actual  bar hai, jiska height JavaScript set karta hai.

        // Grade point is displayed on a 10-point scale
        const barHeight = Math.max( //Math.min(100, ...) height ko 100% se zyada hone se rokta hai.
                                    //Math.max(0, ...) negative height ko rokta hai.
0,
            Math.min(100, (gradePoint / 10) * 100)
        );

        bar.style.height = barHeight + "%"; // Uski height set hoti hai

        const subjectName = document.createElement("span");
        subjectName.className = "performance-subject-name";
        subjectName.textContent = record.subject;

        barTrack.appendChild(bar);

        barItem.appendChild(value);
        barItem.appendChild(barTrack);
        barItem.appendChild(subjectName);// bar ke neeche subject ka naam show karega.

        chart.appendChild(barItem); // Naya bar graph container ke andar add ho jata hai.

    });


    // ===== Calculate Performance Insights =====

    // Keep only records with valid grade points
    const validRecords = marksRecords.filter(function(record) { // filter() valid grade points wale records select karta hai.
        return Number.isFinite(Number(record.grade_point));
    });

    // If no valid grade points are available
    if (validRecords.length === 0) {
        document.getElementById("highestGradePoint").textContent = "--"; // textContent HTML ke andr values display krta hai
        document.getElementById("topPerformingSubject").textContent = "--";
        document.getElementById("analysedSubjects").textContent = "0";
        return;
    }

    // Find the record with the highest grade point
    const topRecord = validRecords.reduce(function(highest, current) {// reduce() reduce() highest grade point wala record find karta hai. 

        if (Number(current.grade_point) > Number(highest.grade_point)) {
            return current;
        }

        return highest;
    });

    // Display the calculated information
    document.getElementById("highestGradePoint").textContent =
        topRecord.grade_point;

    // Update Highest Grade Point in Academic Reports
document.getElementById("reportHighestGradePoint").textContent =
    topRecord.grade_point;

    document.getElementById("topPerformingSubject").textContent =
        topRecord.subject;

    document.getElementById("analysedSubjects").textContent =
        validRecords.length;


}


function viewSemesterReport() {

    const sgpa = document.getElementById("reportSGPA").textContent;

    showGWModal(
        "Semester Summary",
        "Your current semester academic overview.",
        "info"
    );

    const modalBody = document.getElementById("gwModalBody");

    // Main report container
    const reportContainer = document.createElement("div");
    reportContainer.className = "gw-semester-report";

    // Section 1: Semester Information
    const infoSection = document.createElement("div");
    infoSection.className = "gw-semester-report-section";

    const infoHeading = document.createElement("h3");
    infoHeading.className = "gw-report-section-heading";
    infoHeading.textContent = "Semester Information";

    const infoText = document.createElement("p");
    infoText.className = "gw-report-description";
    infoText.textContent = "Your current semester academic summary.";

    infoSection.appendChild(infoHeading);
    infoSection.appendChild(infoText);

    // Section 2: SGPA Overview
    const sgpaSection = document.createElement("div");
    sgpaSection.className = "gw-semester-sgpa-card";

    const sgpaLabel = document.createElement("span");
    sgpaLabel.textContent = "Current SGPA";

    const sgpaValue = document.createElement("strong");
    sgpaValue.textContent = sgpa;

    sgpaSection.appendChild(sgpaLabel);
    sgpaSection.appendChild(sgpaValue);

    reportContainer.appendChild(infoSection);
    reportContainer.appendChild(sgpaSection);

    modalBody.appendChild(reportContainer);

    setGWModalActions([
    { text: "Close", action: closeGWModal }
]);

    }

function viewSubjectReport() {

    if (!subjects || subjects.length === 0) {

        showGWModal(
            "No Subjects Found",
            "No subjects have been added yet.",
            "warning"
        );

        setGWModalActions([
            { text: "OK", action: closeGWModal }
        ]);

        return;
    }

    showGWModal(
        "Subject Report",
        "Your registered subjects and their academic details.",
        "info"
    );

    const modalBody = document.getElementById("gwModalBody");

    // Main report container
    const reportContainer = document.createElement("div");
    reportContainer.className = "gw-subject-report";

    // Report heading
    const sectionHeading = document.createElement("h3");
    sectionHeading.className = "gw-report-section-heading";
    sectionHeading.textContent = "Registered Subjects";

    reportContainer.appendChild(sectionHeading);

    // Total subject count
    const summary = document.createElement("div");
    summary.className = "gw-subject-report-summary";

    const summaryLabel = document.createElement("span");
    summaryLabel.textContent = "Total Subjects";

    const summaryValue = document.createElement("strong");
    summaryValue.textContent = subjects.length;

    summary.appendChild(summaryLabel);
    summary.appendChild(summaryValue);

    reportContainer.appendChild(summary);

    // Individual subject cards
    subjects.forEach(function(subject, index) {

        const subjectItem = document.createElement("div");
        subjectItem.className = "gw-subject-report-card";

        const subjectName = document.createElement("h4");
        subjectName.className = "gw-report-subject-name";
        subjectName.textContent =
            (index + 1) + ". " + subject.name;

        const creditsRow = document.createElement("div");
        creditsRow.className = "gw-subject-credits-row";

        const creditsLabel = document.createElement("span");
        creditsLabel.textContent = "Subject Credits";

        const creditsValue = document.createElement("strong");
        creditsValue.textContent = subject.credits;

        creditsRow.appendChild(creditsLabel);
        creditsRow.appendChild(creditsValue);

        subjectItem.appendChild(subjectName);
        subjectItem.appendChild(creditsRow);

        reportContainer.appendChild(subjectItem);
    });

    modalBody.appendChild(reportContainer);

    setGWModalActions([
        { text: "Close", action: closeGWModal }
    ]);
}


function viewPerformanceReport() {

    if (!marksRecords || marksRecords.length === 0) {

        showGWModal(
            "No Performance Data",
            "No performance data available yet.",
            "warning"
        );

        setGWModalActions([
            { text: "OK", action: closeGWModal }
        ]);

        return;
    }

    showGWModal(
        "Performance Report",
        "Your subject-wise academic performance.",
        "info"
    );

    const modalBody = document.getElementById("gwModalBody");

    // Main report container
    const reportContainer = document.createElement("div");
    reportContainer.className = "gw-performance-report";

    // Report section heading
    const sectionHeading = document.createElement("h3");
    sectionHeading.className = "gw-report-section-heading";
    sectionHeading.textContent = "Subject Performance Details";

    reportContainer.appendChild(sectionHeading);

    // Create separate section for every subject
    marksRecords.forEach(function(record, index) {

        const subjectCard = document.createElement("div");
        subjectCard.className = "gw-report-item";

        // Subject name
        const subjectName = document.createElement("h4");
        subjectName.className = "gw-report-subject-name";
        subjectName.textContent =
            (index + 1) + ". " + record.subject;

        subjectCard.appendChild(subjectName);

        // Academic details
        const details = [
            ["Grade", record.grade],
            ["Grade Point", record.grade_point],
            ["Credits", record.credits],
            ["Credit Points", record.credit_points]
        ];

        const detailsContainer = document.createElement("div");
        detailsContainer.className = "gw-report-details";

        details.forEach(function(detail) {

            const detailRow = document.createElement("div");
            detailRow.className = "gw-report-detail-row";

            const label = document.createElement("span");
            label.textContent = detail[0];

            const value = document.createElement("strong");
            value.textContent = detail[1];

            detailRow.appendChild(label);
            detailRow.appendChild(value);

            detailsContainer.appendChild(detailRow);
        });

        subjectCard.appendChild(detailsContainer);

        reportContainer.appendChild(subjectCard);
    });

    modalBody.appendChild(reportContainer);

    setGWModalActions([
    {
        text: "Print Report",
        action: function() {
            window.print(); // Iska kaam browser ka print dialog open karna hai.
        }
    },
    {
        text: "Close",
        action: closeGWModal
    }
]);
}


// =====================================
// GRADEWISE CUSTOM MODAL FUNCTIONS
// =====================================

// Function to open the custom modal
function showGWModal(title, message, type = "info") { // opens pop-up

    const overlay = document.getElementById("gwModalOverlay");
    const modalTitle = document.getElementById("gwModalTitle");
    const modalMessage = document.getElementById("gwModalMessage");
    const modalIcon = document.getElementById("gwModalIcon");

    // Clear previous pop-up content
    const modalBody = document.getElementById("gwModalBody");
    modalBody.innerHTML = "";

    // Set popup content
    modalTitle.textContent = title;
    modalMessage.textContent = message;

    // Set icon according to message type
    if (type === "success") {
        modalIcon.textContent = "✓";
    } 
    else if (type === "error") {
        modalIcon.textContent = "!";
    } 
    else if (type === "warning") {
        modalIcon.textContent = "⚠";
    } 
    else {
        modalIcon.textContent = "ℹ";
    }

    // Show the modal
    overlay.hidden = false;
}


function setGWModalActions(buttons) {

    const actionsContainer = document.getElementById("gwModalActions");

    // Remove previously created buttons
    actionsContainer.innerHTML = "";

    // Create new buttons
    buttons.forEach(function(button) {

        const newButton = document.createElement("button");

        newButton.type = "button";
        newButton.textContent = button.text;

        newButton.addEventListener("click", function() {

            if (button.action) {
                button.action();
            }

        });

        actionsContainer.appendChild(newButton); // button ko pop-up ke andr add krta hai

    });

}


let gwModalResolver = null;
// Function to close the custom modal
function closeGWModal(result = false) {

    const overlay = document.getElementById("gwModalOverlay");

    overlay.hidden = true;

    // Agar confirmation pending hai, toh uska result return karo
    if (gwModalResolver) {
        gwModalResolver(result);
        gwModalResolver = null;
    }

}

function showGWConfirm(title, message) {

    return new Promise(function(resolve) {

        // Confirmation ka result temporarily save karo
        gwModalResolver = resolve;

        showGWModal(title, message, "warning");

        // Confirmation ke buttons create karo
        setGWModalActions([

            {
                text: "Cancel",
                action: function() {
                    closeGWModal(false);
                }
            },

            {
                text: "Confirm",
                action: function() {
                    closeGWModal(true);
                }
            }

        ]);

    });

}


// Close modal when close button is clicked
document.getElementById("gwModalClose").addEventListener("click", function() {
    closeGWModal(false);
});


// Close modal when user clicks outside the popup
document.getElementById("gwModalOverlay").addEventListener("click", function(event) {

    if (event.target === this) {
        closeGWModal();
    }

});


// Close modal when Escape key is pressed
document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {
        closeGWModal();
    }

});

// Show profile photo notifications using GradeWise custom modal
function showProfileNotification(title, message, type = "info") {

    showGWModal(title, message, type);

    setGWModalActions([
        {
            text: "OK",
            action: closeGWModal
        }
    ]);

}



/* =========================================
   GRADEWISE - PROFILE PHOTO FUNCTIONALITY
========================================= */

// Get profile photo elements
const profileAvatarBtn = document.getElementById("profileAvatarBtn");
const profilePhotoInput = document.getElementById("profilePhotoInput");
const cameraPhotoInput = document.getElementById("cameraPhotoInput");

const profileOptionsModal = document.getElementById("profileOptionsModal");
const profileEditorModal = document.getElementById("profileEditorModal");
const profileViewerModal = document.getElementById("profileViewerModal");

const profileAvatarImage = document.getElementById("profileAvatarImage");
const profileInitial = document.getElementById("profileInitial");

const photoEditorArea = document.getElementById("photoEditorArea");
const photoEditorImage = document.getElementById("photoEditorImage");
const profileFinalPreview = document.getElementById("profileFinalPreview");

const largeProfilePhoto = document.getElementById("largeProfilePhoto");

const cameraModal = document.getElementById("cameraModal");
const profileCamera = document.getElementById("profileCamera");
const takeProfilePhoto = document.getElementById("takeProfilePhoto");
const closeCameraModal = document.getElementById("closeCameraModal");

let cameraStream = null;


// Store temporary photo information
let selectedProfilePhoto = null;
let savedProfilePhoto = profileAvatarImage.src && !profileAvatarImage.hidden
    ? profileAvatarImage.src: null;

let photoScale = 1;
let photoX = 0;
let photoY = 0;

let isDraggingPhoto = false;
let dragStartX = 0;
let dragStartY = 0;


// Open profile photo or options
profileAvatarBtn.addEventListener("click", function() {

    if (savedProfilePhoto) { // Checks if the photo is available or not
        largeProfilePhoto.src = savedProfilePhoto; // Placed the save photo in viewer
        profileViewerModal.hidden = false; // Opens photo viewer
    } else { // If there is no photo then it will opwn pop-up options
        profileOptionsModal.hidden = false;
    }

});

// Close options popup
document.getElementById("closeProfileOptions")
.addEventListener("click", function() {
    profileOptionsModal.hidden = true;
});


// Choose photo from device
document.getElementById("chooseProfilePhoto")
.addEventListener("click", function() {

    profileOptionsModal.hidden = true;
    profilePhotoInput.click();

});


// Open device camera
document.getElementById("captureProfilePhoto")
.addEventListener("click", async function() {

    profileOptionsModal.hidden = true;

    try {

        cameraStream = await navigator.mediaDevices.getUserMedia({ // getUserMedia() browser se camera access mangta hai
            video: {
                facingMode: "user"
            },
            audio: false
        });

        profileCamera.srcObject = cameraStream; // ProfileCamera.srcObject — camera stream ko video element se connect karta hai.

        cameraModal.hidden = false;

    } catch (error) {

        console.error("Camera error:", error);

        showProfileNotification(
    "Camera Unavailable",
    "Camera could not be opened. Please check camera permission.",
    "error"
);

        profileOptionsModal.hidden = false;

    }

});

// Handle selected photo
profilePhotoInput.addEventListener("change", handleProfilePhoto);

cameraPhotoInput.addEventListener("change", handleProfilePhoto);


function handleProfilePhoto(event) {

    const file = event.target.files[0];

    if (!file) {
        return;
    }

    if (!file.type.startsWith("image/")) {
        showProfileNotification(
    "Invalid Image",
    "Please select a valid image.",
    "warning"
);
        event.target.value = "";
        return;
    }

    // Release previous temporary image URL
    if (selectedProfilePhoto) {
        URL.revokeObjectURL(selectedProfilePhoto);
    }

    selectedProfilePhoto = URL.createObjectURL(file);

    photoScale = 1;
    photoX = 0;
    photoY = 0;

    photoEditorImage.onload = function() {
        preparePhotoEditor();
        updatePhotoPreview();
    };

    photoEditorImage.src = selectedProfilePhoto;

    profileEditorModal.hidden = false;

    event.target.value = "";

}


// Prepare image inside editor
function preparePhotoEditor() {

    const areaWidth = photoEditorArea.clientWidth;
    const areaHeight = photoEditorArea.clientHeight;

    const imageWidth = photoEditorImage.naturalWidth;
    const imageHeight = photoEditorImage.naturalHeight;

    const coverScale = Math.max(
        areaWidth / imageWidth,
        areaHeight / imageHeight
    );

    const displayWidth = imageWidth * coverScale;
    const displayHeight = imageHeight * coverScale;

    photoEditorImage.style.width = displayWidth + "px";
    photoEditorImage.style.height = displayHeight + "px";

    photoEditorImage.dataset.baseScale = coverScale;

    photoX = (areaWidth - displayWidth) / 2;
    photoY = (areaHeight - displayHeight) / 2;

    updatePhotoTransform();

}


// Apply zoom and position
function updatePhotoTransform() {

    const baseScale = Number(photoEditorImage.dataset.baseScale || 1);

    photoEditorImage.style.transform =
        `translate(${photoX}px, ${photoY}px) scale(${photoScale})`;

    photoEditorImage.style.transformOrigin = "top left";

    document.getElementById("zoomValue").textContent =
        Math.round(photoScale * 100) + "%";

}


// Update final circular preview

function updatePhotoPreview() {

    const areaWidth = photoEditorArea.clientWidth;
    const areaHeight = photoEditorArea.clientHeight;

    const baseScale = Number(photoEditorImage.dataset.baseScale || 1);

    const finalSize = Math.min(areaWidth, areaHeight);

    const cropX = (areaWidth - finalSize) / 2;
    const cropY = (areaHeight - finalSize) / 2;

    const sourceX = (cropX - photoX) / (baseScale * photoScale);
    const sourceY = (cropY - photoY) / (baseScale * photoScale);

    const sourceSize = finalSize / (baseScale * photoScale);

    const canvas = document.createElement("canvas");

    canvas.width = 300;
    canvas.height = 300;

    const context = canvas.getContext("2d");

    context.drawImage(
        photoEditorImage,
        sourceX,
        sourceY,
        sourceSize,
        sourceSize,
        0,
        0,
        300,
        300
    );

    profileFinalPreview.src = canvas.toDataURL("image/jpeg", 0.92);

}


// Zoom in
document.getElementById("zoomInBtn")
.addEventListener("click", function() {

    photoScale = Math.min(3, photoScale + 0.1);

    updatePhotoTransform();
    updatePhotoPreview();

});


// Zoom out
document.getElementById("zoomOutBtn")
.addEventListener("click", function() {

    photoScale = Math.max(1, photoScale - 0.1);

    updatePhotoTransform();
    updatePhotoPreview();

});


// Drag photo with mouse or touch
photoEditorArea.addEventListener("pointerdown", function(event) {

    isDraggingPhoto = true;

    dragStartX = event.clientX - photoX;
    dragStartY = event.clientY - photoY;

    photoEditorArea.setPointerCapture(event.pointerId);

});


photoEditorArea.addEventListener("pointermove", function(event) {

    if (!isDraggingPhoto) {
        return;
    }

    photoX = event.clientX - dragStartX;
    photoY = event.clientY - dragStartY;

    updatePhotoTransform();
    updatePhotoPreview();

});


function stopPhotoDragging() {
    isDraggingPhoto = false;
}

photoEditorArea.addEventListener("pointerup", stopPhotoDragging);
photoEditorArea.addEventListener("pointercancel", stopPhotoDragging);



// Save profile photo to Flask backend
document.getElementById("saveProfilePhoto")
.addEventListener("click", async function() {

    try {

        // Convert cropped preview into a file
        const imageResponse = await fetch(profileFinalPreview.src); // profileFinalPreview.src is the copied photo
        const imageBlob = await imageResponse.blob(); // fetch() convert the photo in blob format

        // Prepare photo for backend upload
        const formData = new FormData(); //Formdata prepares the photo for upload

        formData.append(
            "profile_photo",
            imageBlob,
            "profile-photo.jpg"
        );

        // Send photo to Flask backend
        const response = await fetch("/upload-profile-photo", {
            method: "POST",
            body: formData
        });

        const result = await response.json();

        // Check whether upload was successful
        if (!response.ok || !result.success) {
            showProfileNotification(
    "Photo Upload Failed",
    result.message || "Unable to upload profile photo.",
    "error"
);
            return;
        }

        // Save returned photo URL
        savedProfilePhoto = result.photo_url;

        console.log("Preview URL:", profileFinalPreview.src);
console.log("Saved URL:", savedProfilePhoto);
console.log("Preview dimensions:", profileFinalPreview.naturalWidth, profileFinalPreview.naturalHeight);

        // Display the same saved photo everywhere
profileAvatarImage.src = savedProfilePhoto;
largeProfilePhoto.src = savedProfilePhoto;

profileAvatarImage.hidden = false;
profileInitial.hidden = true;
        // Close photo editor
        profileEditorModal.hidden = true;

        showProfileNotification(
    "Profile Photo Saved",
    "Your profile photo has been saved successfully!",
    "success"
);

    } catch (error) {

        console.error("Profile photo upload error:", error);

        showProfileNotification(
    "Something Went Wrong",
    "Something went wrong while saving your profile photo.",
    "error"
);

    }
// Backend stores the photo in folder and stores it path in database
});


// Cancel editor
document.getElementById("cancelProfileEditor")
.addEventListener("click", function() {

    profileEditorModal.hidden = true;

});


// Close editor using cross button
document.getElementById("closeProfileEditor")
.addEventListener("click", function() {

    profileEditorModal.hidden = true;

});


// View saved profile photo
document.getElementById("viewProfilePhoto")
.addEventListener("click", function() {

    profileOptionsModal.hidden = true;

    if (savedProfilePhoto) {
        largeProfilePhoto.src = savedProfilePhoto;
        profileViewerModal.hidden = false;
    }

});



// Edit/change saved photo
document.getElementById("editProfilePhoto")
.addEventListener("click", function() {

    profileViewerModal.hidden = true;
    profileOptionsModal.hidden = false;

});


// Close viewer
document.getElementById("closeProfileViewer")
.addEventListener("click", function() {

    profileViewerModal.hidden = true;

});

// Capture photo from live camera
takeProfilePhoto.addEventListener("click", function() {

    if (!cameraStream) {
        showProfileNotification(
    "Camera Unavailable",
    "Camera is not available.",
    "error"
);
        return;
    }

    const canvas = document.createElement("canvas");

    canvas.width = profileCamera.videoWidth;
    canvas.height = profileCamera.videoHeight;

    const context = canvas.getContext("2d");

    context.drawImage(
        profileCamera,
        0,
        0,
        canvas.width,
        canvas.height
    );

    const capturedPhoto = canvas.toDataURL("image/jpeg", 0.92);

    stopCamera();

    profileOptionsModal.hidden = true;

    photoScale = 1;
    photoX = 0;
    photoY = 0;

    photoEditorImage.onload = function() {
        preparePhotoEditor();
        updatePhotoPreview();
    };

    photoEditorImage.src = capturedPhoto;

    profileEditorModal.hidden = false;

});

// Stop camera stream
function stopCamera() {

    if (cameraStream) {

        cameraStream.getTracks().forEach(function(track) {
            track.stop();
        });

        cameraStream = null;
    }

    profileCamera.srcObject = null;

    cameraModal.hidden = true;

}

// Close camera window
closeCameraModal.addEventListener("click", function() {

    stopCamera();

    profileOptionsModal.hidden = false;

});

// Remove profile photo
document.getElementById("removeProfilePhoto")
.addEventListener("click", function() {

    // Remove saved photo
    savedProfilePhoto = null;

    // Hide profile image
    profileAvatarImage.src = "";
    profileAvatarImage.hidden = true;

    // Show student's first letter
    profileInitial.hidden = false;

    // Close profile photo viewer
    profileViewerModal.hidden = true;

});



