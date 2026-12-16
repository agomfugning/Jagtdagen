# Fuglestemmer i FalbeJagt

Genkendelsen bruger BirdNET fra K. Lisa Yang Center for Conservation Bioacoustics (Cornell Lab of Ornithology) og TU Chemnitz.

- `js/` er kopieret fra [birdnet-team/real-time-pwa](https://github.com/birdnet-team/real-time-pwa) (MIT, se `LICENSE-real-time-pwa-MIT.txt`). `js/birdnet/detector.js` er ændret, så BirdBox ikke hentes.
- `models/v3/` er BirdNET+ V3.0 Global 10K FP16 BNL fra birdnet-team/birdnet-live-app (commit c61c2ba), Apache License 2.0 med acceptable use policy. Danske navne fra samme taksonomi.
- `models/geo/` er BirdNET+ Geomodel V4.0 (release v4.0 i birdnet-team/geomodel), Apache License 2.0 med acceptable use policy.
- `vendor/onnxruntime-web/` er ONNX Runtime Web 1.30.0 (MIT, Microsoft).

Kahl, S., Wood, C. M., Eibl, M., & Klinck, H. (2021). BirdNET: A deep learning solution for avian diversity monitoring. Ecological Informatics, 61, 101236.
