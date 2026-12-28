import { test } from "node:test"
import assert from "node:assert/strict"
import { app } from "../app.js"

test("GET / responds with the greeting", async (t) => {
    const server = app.listen(0)
    t.after(() => server.close())
    const { port } = server.address()

    const res = await fetch(`http://127.0.0.1:${port}/`)
    assert.equal(res.status, 200)
    assert.equal(await res.text(), "Hello World from EC2!")
})
