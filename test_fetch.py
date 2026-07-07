import requests
res = requests.get('http://127.0.0.1:8000/api/graph/info')
print(res.json())
res = requests.get('http://127.0.0.1:8000/api/graph/data')
print(res.text[:500])
