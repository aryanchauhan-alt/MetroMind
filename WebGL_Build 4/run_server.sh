#!/bin/bash
cd "/Users/archit/Downloads/Digital-Twin-Of-A-Traffic-Junction-Using-Unity3D-main/Assets/../WebGL_Build"
python3 -m http.server 8080 &
sleep 2
open http://localhost:8080
