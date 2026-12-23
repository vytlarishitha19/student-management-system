import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { PrismaClient } from "../generated/prisma/client.ts";
import { PrismaPg } from "@prisma/adapter-pg";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// PostgreSQL connection
if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing from .env");
}

const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL
});

const prisma = new PrismaClient({ adapter });

// Express application
const app = express();
app.use(cors());
app.use(express.json());

// Serve frontend files
app.use(
    express.static(
        path.resolve(__dirname, "../../frontend"),
        { index: false }
    )
);

// Validate student information
function validateStudent(data, partial = false) {
    const fields = ["name", "email", "course"];

    for (const field of fields) {
        if ((!partial || data[field] !== undefined) &&
            (typeof data[field] !== "string" ||
             data[field].trim() === "")) {
            return `${field} must be a non-empty string`;
        }
    }

    if (!partial || data.age !== undefined) {
        if (!Number.isInteger(data.age) ||
            data.age < 1 ||
            data.age > 120) {
            return "Age must be an integer between 1 and 120";
        }
    }

    if (data.email !== undefined &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        return "Please provide a valid email address";
    }

    return null;
}

// Validate student ID
function getStudentId(value) {
    const id = Number(value);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return null;
    }

    return id;
}

// Handle database errors
function handleError(error, res) {
    console.error("Database error:", error);

    if (error.code === "P2002") {
        return res.status(409).json({
            message: "A student with this email already exists"
        });
    }

    if (error.code === "P2025") {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    return res.status(500).json({
        message: "Internal server error"
    });
}
// Home route - Serve frontend
app.get("/", (req, res) => {
    res.sendFile(
        path.resolve(__dirname, "../../frontend/index.html")
    );
});

// GET ALL STUDENTS
app.get("/api/students", async (req, res) => {
    try {
        const students = await prisma.student.findMany({
            orderBy: {
                id: "asc"
            }
        });

        res.json(students);
    } catch (error) {
        handleError(error, res);
    }
});

// GET STUDENT BY ID
app.get("/api/students/:id", async (req, res) => {
    const id = getStudentId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            message: "Invalid student ID"
        });
    }

    try {
        const student = await prisma.student.findUnique({
            where: { id }
        });

        if (!student) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        res.json(student);
    } catch (error) {
        handleError(error, res);
    }
});

// ADD STUDENT
app.post("/api/students", async (req, res) => {
    const { name, email, course, age } = req.body;

    const errorMessage = validateStudent({
        name,
        email,
        course,
        age
    });

    if (errorMessage) {
        return res.status(400).json({
            message: errorMessage
        });
    }

    try {
        const newStudent = await prisma.student.create({
            data: {
                name: name.trim(),
                email: email.trim(),
                course: course.trim(),
                age
            }
        });

        res.status(201).json({
            message: "Student added successfully",
            student: newStudent
        });
    } catch (error) {
        handleError(error, res);
    }
});

// UPDATE STUDENT
app.put("/api/students/:id", async (req, res) => {
    const id = getStudentId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            message: "Invalid student ID"
        });
    }

    const { name, email, course, age } = req.body;

    const data = {};

    if (name !== undefined) data.name = name;
    if (email !== undefined) data.email = email;
    if (course !== undefined) data.course = course;
    if (age !== undefined) data.age = age;

    if (Object.keys(data).length === 0) {
        return res.status(400).json({
            message: "Provide at least one field to update"
        });
    }

    const errorMessage = validateStudent(data, true);

    if (errorMessage) {
        return res.status(400).json({
            message: errorMessage
        });
    }

    for (const field of ["name", "email", "course"]) {
        if (data[field] !== undefined) {
            data[field] = data[field].trim();
        }
    }

    try {
        const updatedStudent = await prisma.student.update({
            where: { id },
            data
        });

        res.json({
            message: "Student updated successfully",
            student: updatedStudent
        });
    } catch (error) {
        handleError(error, res);
    }
});

// DELETE STUDENT
app.delete("/api/students/:id", async (req, res) => {
    const id = getStudentId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            message: "Invalid student ID"
        });
    }

    try {
        await prisma.student.delete({
            where: { id }
        });

        res.json({
            message: "Student deleted successfully"
        });
    } catch (error) {
        handleError(error, res);
    }
});
// START SERVER
const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        await prisma.$connect();

        console.log("PostgreSQL database connected successfully!");

        app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running on port ${PORT}`);
});
    } catch (error) {
        console.error("Failed to connect to PostgreSQL:", error);
        await prisma.$disconnect();
        process.exit(1);
    }
}

startServer();
