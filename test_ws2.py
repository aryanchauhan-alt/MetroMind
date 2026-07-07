import websocket
import json

def on_message(ws, message):
    data = json.loads(message)
    if data.get('type') == 'ssot_update':
        edges = data.get('graph', {}).get('edges', [])
        for e in edges:
            if e.get('target') == 5:
                print(f"Edge {e['source']}->5 queue: {e.get('queue_length')} pres: {e.get('has_presence')}")

ws = websocket.WebSocketApp("ws://127.0.0.1:8000/ws/algorithm/test", on_message=on_message)
ws.run_forever()
