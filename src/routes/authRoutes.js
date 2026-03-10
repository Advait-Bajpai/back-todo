import express, { request } from 'express'
import bcrypt, { hash } from 'bcryptjs' // encrypting the passwords
import jwt from 'jsonwebtoken' // apha numeric key essentially to secure user passwords to authenticate at future network requests
// import db from '../db.js'
import prisma from '../prismaClient.js'
// import { data } from 'react-router-dom'

const router = express.Router()

// Register a new user endpoint /auth/register
router.post('/register', async (req, res) => {
    const { username, password } = req.body
    // save the username and irreversivbly encrypted password 
    // encrypt the password

    const hashedPassword = bcrypt.hashSync(password, 8)

    // console.log(hashedPassword)
    // console.log(username,password)

    // save the new user and hashed password to the db
    try {
        // const insertUser = db.prepare(`INSERT INTO users (username, password)
        // VALUES (?, ?)`)
        // const result = insertUser.run(username, hashedPassword)

        // Prisma
        const user = await prisma.user.create({
            data: {
                username,
                password: hashedPassword
            }
        })

        // noew that we have a user, I want to add their first todo for them
        const defaultTodo = 'Hello :) Add yout first todo!'
        // const insertTodo = db.prepare(`INSERT INTO todos (user_id, task) VALUES (?, ?)`)
        // insertTodo.run(result.lastInsertRowid, defaultTodo)
        await prisma.todo.create({
            data: {
                task: defaultTodo,
                userId: user.id
            }
        })

        // create a token
        // const token = jwt.sign({id: result.lastInsertRowid},process.env.JWT_SECRET,{expiresIn: '24h'})
        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '24h' })

        res.json({ token })
    } catch (err) {
        console.log(err.message)
        res.sendStatus(503)
    }
})

router.post('/login', async (req, res) => {
    // We get their email, and we look up the password assocaited with that emailin the datebase
    // but  we get it back and see it's encrupted, which means that we cannot compare it to the one user just used trying to login 
    // so what we can to do, is again one way encrypt the password the user jsut entered

    const { username, password } = req.body
    try {

        // const getUser = db.prepare('SELECT * FROM users WHERE username = ?')
        // const user = getUser.get(username)

        const user = await prisma.user.findUnique({
            where: {
                username: username
            }
        })

        // If we cannot find the user associated with that username, return out from the function
        if (!user) { return res.status(404).send({ message: "User not found" }) }
        console.log(user)
        const passwordIsValid = bcrypt.compareSync(password, user.password)

        // If password does not match, return out of the function
        if (!passwordIsValid) {
            return res.status(401).send({ message: "Invalid Password" })
        }
        // Then we've a successful authentication
        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '24h' })
        res.json({ token })
    } catch (err) {
        console.log(err.message)
        res.sendStatus(503)
    }
})

export default router

