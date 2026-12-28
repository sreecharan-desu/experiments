const { SirenAlert, Admin } = require('./db/db');
const express = require('express');const bcrypt = require('bcrypt')
const cors = require('cors');
const mainRouter = require('./routes/mainRoute');
const app = express();
if (!process.env.MAIL_PASSWORD) {
    console.error('MAIL_PASSWORD is not set; outgoing emails will fail');
}
app.use(express.json());
app.use(cors());
const policeEmail = 'publicpolice05@gmail.com';
const womeEmail = 'womenorganization62@gmail.com';

// backendurl (deployment): https://campus-schield-backend-api.vercel.app/
app.get('/', (req, res) => {
    res.send("Hello from backend");
});

app.use("/api/v1/", mainRouter);

async function startServer() {
    try {
        // await SirenAlert.deleteMany();

            // const saltRounds = 4;
            // const hashed_password = await bcrypt.hash("<admin-password>", saltRounds);

            // await Admin.create({
            //     Username: "Police",
            //     Password: hashed_password,
            //     Email: policeEmail,
            // });

            // const hashed_password2 = await bcrypt.hash("<admin-password>", saltRounds);

            // await Admin.create({
            //     Username: "WomenOrg",
            //     Password: hashed_password2,
            //     Email: womeEmail,
            // });


        app.listen(5000, () => {
            console.log("Listening on port 5000....");
        });
    } catch (error) {
        console.error("Error deleting records:", error);
    }
}

startServer();
