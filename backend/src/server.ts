import { WebSocketServer } from 'ws';
import { getAgentResponse } from './agent';
import * as dotenv from 'dotenv';

dotenv.config();

const wss = new WebSocketServer({ port: 8080, host: '0.0.0.0' });

console.log('Gemini Omni-Guardian Backend is running on port 8080');

wss.on('connection', (ws) => {
    console.log('Client connected');

    ws.on('message', async (message) => {
        try {
            const data = JSON.parse(message.toString());
            if (data.type === 'stream') {
                const response = await getAgentResponse("Analyze the current image. Is there any danger?", data.image);
                console.log('🤖 Gemini Video Analysis:', response);
                ws.send(JSON.stringify({ type: 'response', text: response }));
            }
            
            if (data.type === 'chat') {
                const response = await getAgentResponse(data.text);
                console.log('💬 Gemini Chat Response:', response);
                ws.send(JSON.stringify({ type: 'response', text: response }));
            }
        } catch (error) {
            console.error('Error processing message:', error);
        }
    });

    ws.on('close', () => {
        console.log('Client disconnected');
    });
});
