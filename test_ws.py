import asyncio
import websockets
import json

async def test_ws():
    uri = "ws://127.0.0.1:8000/ws/algorithm/test_client"
    async with websockets.connect(uri) as websocket:
        print("Connected to WebSocket")
        for _ in range(5):
            message = await websocket.recv()
            data = json.loads(message)
            print(f"Received type: {data.get('type')}")
            if data.get('type') == 'ssot_update':
                edges = data.get('graph', {}).get('edges', [])
                for e in edges:
                    if e.get('target') == 5:
                        print(f"Edge {e['source']}->5 queue: {e.get('queue_length')} pres: {e.get('has_presence')}")

asyncio.run(test_ws())
