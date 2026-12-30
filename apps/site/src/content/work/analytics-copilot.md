---
title: Building an AI copilot for Flipkart analysts
summary: Say an analyst wants to know which categories saw the biggest drop in sales last month. They can ask by voice or text. I built the interface that brings the conversation, custom charts and root cause analysis together.
description: How I built the React interface for Flipkart’s AI copilot, where analysts ask questions by text or voice, see custom charts and explore what drove a change.
linkText: Read the copilot case study
callNo: "331.7\nCOP"
credit: UI Engineer · Flipkart via EnterpriseMinds
stack: [React, Redux, WebSockets, Node.js]
order: 1
---

A dashboard makes sense for a question you ask every week. For a question you need to answer once, the same setup gets in the way. You still have to pick a metric, set the filters and build a chart.

I built the React interface for the AI copilot in Plato, Flipkart’s analytics platform. Analysts can ask a question in plain language, either by typing or speaking. They can see the result in a custom chart and use root cause analysis to explore what drove a change.

## From a chart to an investigation

Consider an analyst looking into a fall in sales. A chart can show when sales dropped and which categories changed most. The next question is why. Bringing root cause analysis into the conversation lets the analyst continue that investigation without setting up a separate dashboard for it.

## Adding voice input

I compared the Web Speech API, Vosk and Whisper before writing the technical specification for speech-to-text. The browser streams audio over WebSockets to a Node.js gateway. The gateway connects to Google Cloud Speech-to-Text and keeps service credentials on the server.

## Recovering an interrupted reply

When a connection drops halfway through an answer, opening a new socket only restores the connection. The analyst also needs the conversation back. I added automatic reconnection and restored the conversation state. I also fixed a polling race that could show the same reply twice when requests overlapped.

## What changed for analysts

Analysts could go from a question to a chart and a root cause investigation in the same conversation. For one-off questions, that removed the work of building and configuring a new dashboard.
