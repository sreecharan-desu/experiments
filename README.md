# experiments

small projects, demos and coursework, collected in one place.

each folder under `apps/` is a self-contained project. browse them at [experiments.sreecharandesu.in](https://experiments.sreecharandesu.in).

`apps/internship-pow` is the original contents of this repository.

## full-stack apps

- [aloe](apps/aloe) — sentinel: self-healing pipeline for bright data scraper studio collectors. detects empty fields, heals in place, re-runs and diffs. next.js.
- [chroma-post](apps/chroma-post) — social post creator: captions plus visuals with background removal and stock backgrounds. react + vite.
- [echo-ink](apps/echo-ink) — minimal blogging platform: write, publish and read posts with a rich text editor, search and author pages. react, express.
- [edge-ai](apps/edge-ai) — landing page for an edge ai concept, with no model or inference code in the repo. react, vite, tailwind css.
- [eigenh-ai](apps/eigenh-ai) — marketing site for eigenh ai, a front-desk ai agent for independent u.s. dental practices. next.js, tailwind css.
- [getpgn](apps/getpgn) — ai chess scoresheet digitizer: handwritten sheets to validated pgn, with shareable games. next.js, prisma, gemini.
- [git-seek](apps/git-seek) — search github users and browse their profile, repositories, followers and following. react + vite, recoil, tailwind css.
- [guava](apps/guava) — bunkwise: attendance tracker that shows how many classes you can miss and still keep 75%. react + vite, localstorage.
- [hackx](apps/hackx) — course site for hackx.wtf with razorpay checkout and a launch coupon. next.js, next-auth, node video transcoding worker.
- [kabuka](apps/kabuka) — marketing landing for kabuka: local commerce, everyday services and care on one platform. vite, react, tailwind css.
- [kits](apps/kits) — digital products store: templates, systems and playbooks for builders. razorpay checkout and protected downloads. next.js.
- [mango](apps/mango) — truck routing: compares driving routes by forecast weather along the way, adjusted for load weight. react + leaflet, django rest api.
- [nebula-chatbot](apps/nebula-chatbot) — chatbot on self-hosted small llms (qwen2.5, hammer2.1) with request routing and web search. next.js, llama.cpp, caddy.
- [odoo-hackathon-2026](apps/odoo-hackathon-2026) — transitops: fleet, trips, maintenance and fuel ops with rbac. fastapi, postgres, react. odoo hackathon 2026.
- [schat](apps/schat) — realtime public chat client on websockets, with a live online-user count. next.js, react, typescript, tailwind css.
- [spay](apps/spay) — payments app experiments in a turborepo: a next.js user app with next-auth and shared ui and config packages.
- [taskmaster](apps/taskmaster) — todo app with user and admin dashboards. react + vite, recoil, tailwind css, express, mongodb, zod, jwt auth.
- [todo-app](apps/todo-app) — simple todo app: add, tap to complete, delete, saved on-device with asyncstorage. expo, react native, typescript.
- [youre-invited](apps/youre-invited) — a house party on the internet: write your name and come in to lights, a house beat and a bar. next.js, tailwind css.

## campus & community

- [campus-hub](apps/campus-hub) — campus events platform: admins publish events, students register. react + vite, recoil, tailwind css, express, mongodb.
- [campus-shield](apps/campus-shield) — campus safety app: incident reports, emergency contacts, siren alerts and an admin view. react, express, mongodb, jwt.
- [club-portal-backend](apps/club-portal-backend) — club portal api: member auth, a members chat room and event-day q&a with sources. express, prisma, neon, amazon ses.
- [hho-admin](apps/hho-admin) — content admin for the helping hands organization site: announcements, campaigns, fundraisers. express, mongodb, react.
- [hho-site](apps/hho-site) — public website for helping hands organization, a student-led nonprofit at rgukt ongole. next.js, statically prerendered.
- [nptel-iot-practice](apps/nptel-iot-practice) — practice platform for nptel introduction to iot: 12 weeks, 180 mcq, msq and true/false questions. vite + typescript.
- [studentlist](apps/studentlist) — hall ticket lookup: admission number lookup, photo upload, preview. react, express, vercel. sample data only.
- [study-space](apps/study-space) — host and join study sessions with a subject, venue and time. react, express, mongodb, jwt, emailed security codes.
- [vinirji](apps/vinirji) — badminton events platform: registration, partner picking, match generation. react, express, mongodb.
- [vinirjichess](apps/vinirjichess) — chess module for vinirji: bots, puzzles, lessons and analysis. next.js, socket.io multiplayer, firebase, dynamodb.

## apis & backends

- [dev-chronicles](apps/dev-chronicles) — early express + mongodb backend experiments: admins, rooms and mail. express 5, mongoose, jwt, nodemailer.
- [leetcode-patterns](apps/leetcode-patterns) — leetcode-style judge skeleton: an express api that queues submissions in redis, a worker and a websocket server.
- [notification-service-synapstore](apps/notification-service-synapstore) — notification service for synapstore: http publish, server-sent events, web push, redis streams history. express, docker.
- [prewise-requests](apps/prewise-requests) — request review workflow with role-based, backend-enforced status transitions. next.js, typescript, zod.
- [redis-crud-cache-demo](apps/redis-crud-cache-demo) — redis cache-aside crud demo with nestjs, fastify, postgres, and a durable invalidation outbox.
- [schat-ws-server](apps/schat-ws-server) — websocket server behind schat: broadcasts messages, pushes online-user counts, heartbeats. node, typescript, ws, docker.
- [student-education-api](apps/student-education-api) — rest api for an ap scert class 6-10 learning app: jwt auth, dashboard, progress, bookmarks. nestjs, fastify, prisma.
- [switch-incident-desk](apps/switch-incident-desk) — linked-room incident triage, release correlation, and human-gated rollback workflow.
- [trpc-api](apps/trpc-api) — standalone trpc server and client in typescript, with zod input validation. trpc v10, run with tsx, no env needed.
- [trpc-playground](apps/trpc-playground) — trpc playground: a mongodb and jwt server with node, next.js and react + vite clients. trpc v10, zod, typescript.

## auth & infra demos

- [aws-ec2-instance](apps/aws-ec2-instance) — minimal express 5 app used to practice deploying a node server on aws ec2. one index.js, no env needed.
- [ci-cd-pipeline](apps/ci-cd-pipeline) — next.js app with a dockerfile and a github actions workflow that builds and pushes the image on every push to main.
- [containerization-docker](apps/containerization-docker) — express + mongodb hello-world packaged with a dockerfile and docker compose. typescript, mongoose, api on port 3000.
- [cookie-auth](apps/cookie-auth) — jwt auth in http-only cookies: sign up, sign in and logout. express 5, mongoose, bcrypt, react 19 + vite, recoil.
- [country-app](apps/country-app) — shows your country and its cctld from your ip, with optional email otp. html and vercel serverless functions.
- [nextauthx](apps/nextauthx) — next-auth with email/password credentials, github and google, backed by prisma on mongodb. next.js 15, typescript.
- [project-template](apps/project-template) — shell scripts that set up a fresh ubuntu machine: vs code, fonts, nvm + node, docker, browsers.
- [starter-templates](apps/starter-templates) — two starters copied into new projects: an express + typescript backend and a react + typescript + tailwind css client.

## learning & archives

- [2025-prediction](apps/2025-prediction) — a playful 2025 predictions board. react + vite + tailwind css frontend, express + mongodb (mongoose) api.
- [dsa](apps/dsa) — c++ dsa practice from the early days, organized in day folders. build and run each file with g++ on the command line.
- [hackx-slides](apps/hackx-slides) — readable markdown learning tracks for hackx, with lessons rendered as a web app. next.js, tailwind css, typescript.
- [internship-pow](apps/internship-pow) — internship proof of work, one tag per day: small react and react native apps, reports and an hrms backend api.
- [manusmriti-intern-tasks](apps/manusmriti-intern-tasks) — intern round tasks: a jwt auth service with react ui, a magic-byte file upload api and an llm ticket classifier.
- [number-to-words](apps/number-to-words) — write numbers out in english words, in the indian system (lakh, crore) or the international one. python cli and web page.
- [portfolio-v0](apps/portfolio-v0) — initial portfolio version, formerly v0.sreecharandesu.in. react, vite, typescript, tailwind css.
- [portfolio-v1](apps/portfolio-v1) — previous portfolio site, superseded by portfolio-minimal. next.js 16, react 19, tailwind css 4, framer motion, three.js.
- [quantum-book](apps/quantum-book) — quantum computing notes: a qubit notebook, pdf problem sets and lecture snapshots. runs on jupyter and python.
