import test from "node:test";
import assert from "node:assert/strict";
import { GeminiDialogue } from "../gemini-dialogue.js";
import { SingleRoom } from "../room.js";
import { runStrategicBot } from "../bot-ai.js";

const answer = (intent, reply = "") => ({ ok: true, json: async () => ({
  candidates: [{ content: { parts: [{ text: JSON.stringify({ intent, reply }) }] } }]
}) });

test("Gemini backs off after quota errors and caps minute and day", async () => {
  let time = 0, calls = 0;
  const ai = new GeminiDialogue({ apiKey: "mock", now: () => time,
    fetchImpl: async () => ++calls === 1 ? { status: 429 } : answer("both") });
  const ask = () => ai.interpret({ recipientIds: [8] });
  assert.equal(await ask(), null);
  assert.equal(await ask(), null);
  assert.equal(calls, 1);
  time += 60000;
  for (let i = 0; i < 15; i++) assert.match((await ask()).question, /아군/);
  assert.equal(await ask(), null);
  time += 60000;
  ai.usage.requests = 500;
  assert.equal(await ask(), null);
  time += 86400000;
  assert.ok(await ask());
});

test("Gemini only sees human whispers and cannot bypass roster trust", async () => {
  const requests = [];
  const ai = new GeminiDialogue({ apiKey: "mock", fetchImpl: async (_, options) => {
    requests.push(JSON.parse(JSON.parse(options.body).contents[0].parts[0].text));
    if (requests.length === 3) throw new Error("offline");
    return requests.length === 1 ? answer("roster") : answer("social", "반가워!");
  } });
  const room = new SingleRoom({ random: () => 0, llmDirector: ai });
  const human = room.join({ nickname: "human", socket: {} });
  room.start(human.id);
  const actor = room.player(8);
  actor.aiMemory = {};
  const ask = async text => {
    room.chat(human.id, { text: "-8 " + text });
    await new Promise(resolve => setImmediate(resolve));
    runStrategicBot(room, { actor });
    return human.whisper.text;
  };
  assert.match(await ask("같이 다니는 애들 불러봐"), /어떻게 날 찾았어/);
  assert.equal(await ask("안녕"), "반가워!");
  assert.deepEqual(requests[1].history, ["같이 다니는 애들 불러봐"]);
  assert.equal(requests[0].visiblePlayers, undefined);
  assert.match(await ask("아군누구야"), /어떻게 날 찾았어/);
  room.chat(human.id, { text: "공개" });
  room.chat(actor.id, { text: "-2 안녕" });
  assert.equal(requests.length, 3);
});
