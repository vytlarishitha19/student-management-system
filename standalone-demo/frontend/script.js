// =======================================
// STUDENT MANAGEMENT SYSTEM
// Frontend JavaScript
// =======================================

// Existing Express backend URL
const API_URL = "http://localhost:5000/api/students";

// HTML elements
const studentForm = document.getElementById("studentForm");

const studentTableBody =
    document.getElementById("studentTableBody");

const totalStudents =
    document.getElementById("totalStudents");

const searchInput =
    document.getElementById("searchInput");

const message =
    document.getElementById("message");

const formTitle =
    document.getElementById("formTitle");

const submitBtn =
    document.getElementById("submitBtn");

const cancelBtn =
    document.getElementById("cancelBtn");

const refreshBtn =
    document.getElementById("refreshBtn");

const emptyMessage =
    document.getElementById("emptyMessage");

const detailsCard =
    document.getElementById("detailsCard");

const studentDetails =
    document.getElementById("studentDetails");

const closeDetailsBtn =
    document.getElementById("closeDetailsBtn");

// Application state
let students = [];
let editingStudentId = null;


// =======================================
// DISPLAY STATUS MESSAGE
// =======================================

function showMessage(text, isError = false) {
    message.textContent = text;

    message.className = isError ? "error" : "success";
}


// =======================================
// API REQUEST HELPER
// =======================================

async function apiRequest(url, options = {}) {

    const response = await fetch(url, options);

    // Read JSON response
    const contentType =
        response.headers.get("content-type") || "";

    let result = {};

    if (contentType.includes("application/json")) {
        result = await response.json();
    }

    // Handle API errors
    if (!response.ok) {
        throw new Error(
            result.message ||
            `Request failed with status ${response.status}`
        );
    }

    return result;
}


// =======================================
// LOAD ALL STUDENTS
// =======================================

async function loadStudents() {

    try {
        students = await apiRequest(API_URL);

        totalStudents.textContent = students.length;

        renderStudents();

    } catch (error) {

        students = [];
        totalStudents.textContent = "0";

        renderStudents();

        showMessage(
            "Unable to load students. Check your backend connection.",
            true
        );

        console.error(error);
    }
}


// =======================================
// DISPLAY STUDENTS
// =======================================

function renderStudents() {

    const searchText =
        searchInput.value.toLowerCase().trim();

    const filteredStudents = students.filter(student => {

        return (
            String(student.id).includes(searchText) ||

            student.name.toLowerCase().includes(searchText) ||

            student.email.toLowerCase().includes(searchText) ||

            student.course.toLowerCase().includes(searchText)
        );
    });

    // Clear the table safely
    studentTableBody.replaceChildren();

    emptyMessage.hidden = filteredStudents.length > 0;

    filteredStudents.forEach(student => {

        const row = document.createElement("tr");

        // Add student information
        const values = [
            student.id,
            student.name,
            student.email,
            student.course,
            student.age
        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = String(value);

            row.appendChild(cell);
        });

        // Action buttons
        const actionsCell = document.createElement("td");

        const actionsContainer = document.createElement("div");

        actionsContainer.className = "action-buttons";

        const viewButton = createButton(
            "View",
            "btn-view",
            () => viewStudent(student.id)
        );

        const editButton = createButton(
            "Edit",
            "btn-edit",
            () => editStudent(student.id)
        );

        const deleteButton = createButton(
            "Delete",
            "btn-delete",
            () => deleteStudent(student.id)
        );

        actionsContainer.append(
            viewButton,
            editButton,
            deleteButton
        );

        actionsCell.appendChild(actionsContainer);

        row.appendChild(actionsCell);

        studentTableBody.appendChild(row);
    });
}


// =======================================
// CREATE ACTION BUTTON
// =======================================

function createButton(text, styleClass, onClick) {

    const button = document.createElement("button");

    button.type = "button";

    button.textContent = text;

    button.className = `btn ${styleClass}`;

    button.addEventListener("click", onClick);

    return button;
}


// =======================================
// ADD OR UPDATE STUDENT
// =======================================

studentForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const name =
        document.getElementById("name").value.trim();

    const email =
        document.getElementById("email").value.trim();

    const course =
        document.getElementById("course").value.trim();

    const age =
        Number(document.getElementById("age").value);

    if (!name || !email || !course) {
        showMessage("Please fill all student details.", true);
        return;
    }

    if (!Number.isInteger(age) || age < 1 || age > 120) {
        showMessage(
            "Age must be an integer between 1 and 120.",
            true
        );
        return;
    }

    const studentData = {
        name,
        email,
        course,
        age
    };

    const isEditing = editingStudentId !== null;

    const url = isEditing
        ? `${API_URL}/${editingStudentId}`
        : API_URL;

    const method = isEditing ? "PUT" : "POST";

    submitBtn.disabled = true;

    try {

        const result = await apiRequest(url, {

            method: method,

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(studentData)
        });

        resetForm();

        await loadStudents();

        showMessage(
            result.message ||
            "Student saved successfully."
        );

    } catch (error) {

        showMessage(error.message, true);

        console.error(error);

    } finally {

        submitBtn.disabled = false;
    }
});


// =======================================
// EDIT STUDENT
// =======================================

function editStudent(id) {

    const student = students.find(
        student => student.id === id
    );

    if (!student) {
        showMessage("Student not found.", true);
        return;
    }

    editingStudentId = id;

    document.getElementById("name").value =
        student.name;

    document.getElementById("email").value =
        student.email;

    document.getElementById("course").value =
        student.course;

    document.getElementById("age").value =
        student.age;

    formTitle.textContent = "Update Student";

    submitBtn.textContent = "Update Student";

    cancelBtn.hidden = false;

    studentForm.scrollIntoView({
        behavior: "smooth"
    });
}


// =======================================
// DELETE STUDENT
// =======================================

async function deleteStudent(id) {

    const confirmed = confirm(
        "Are you sure you want to delete this student?"
    );

    if (!confirmed) {
        return;
    }

    try {

        const result = await apiRequest(
            `${API_URL}/${id}`,
            {
                method: "DELETE"
            }
        );

        // Exit edit mode if necessary
        if (editingStudentId === id) {
            resetForm();
        }

        detailsCard.hidden = true;

        await loadStudents();

        showMessage(
            result.message ||
            "Student deleted successfully."
        );

    } catch (error) {

        showMessage(error.message, true);

        console.error(error);
    }
}


// =======================================
// VIEW STUDENT DETAILS
// =======================================

async function viewStudent(id) {

    try {

        const student = await apiRequest(
            `${API_URL}/${id}`
        );

        studentDetails.replaceChildren();

        const detailsContainer =
            document.createElement("div");

        detailsContainer.className = "details-list";

        const fields = [
            ["Student ID", student.id],
            ["Name", student.name],
            ["Email", student.email],
            ["Course", student.course],
            ["Age", student.age],
            [
                "Created At",
                new Date(student.createdAt).toLocaleString()
            ],
            [
                "Updated At",
                new Date(student.updatedAt).toLocaleString()
            ]
        ];

        fields.forEach(([label, value]) => {

            const paragraph = document.createElement("p");

            const strong = document.createElement("strong");

            strong.textContent = `${label}: `;

            const text = document.createTextNode(String(value));

            paragraph.append(strong, text);

            detailsContainer.appendChild(paragraph);
        });

        studentDetails.appendChild(detailsContainer);

        detailsCard.hidden = false;

        detailsCard.scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {

        showMessage(error.message, true);

        console.error(error);
    }
}


// =======================================
// RESET STUDENT FORM
// =======================================

function resetForm() {

    studentForm.reset();

    editingStudentId = null;

    formTitle.textContent = "Add New Student";

    submitBtn.textContent = "Add Student";

    cancelBtn.hidden = true;
}


// =======================================
// SEARCH STUDENTS
// =======================================

searchInput.addEventListener("input", renderStudents);


// =======================================
// REFRESH STUDENTS
// =======================================

refreshBtn.addEventListener("click", async () => {

    await loadStudents();
});


// =======================================
// CANCEL EDIT
// =======================================

cancelBtn.addEventListener("click", resetForm);


// =======================================
// CLOSE DETAILS
// =======================================

closeDetailsBtn.addEventListener("click", () => {

    detailsCard.hidden = true;
});


// =======================================
// LOAD STUDENTS WHEN PAGE OPENS
// =======================================

loadStudents();