---
baslik: "Autonomous Star Tracking System"
kisaAd: "Star Tracker"
ustSatir: "2026 · team project"
aciklama: "Telescope tracking system with autonomous and manual modes on STM32. My role: sensor calculations."
etiketler: ["STM32F401RE", "MPU6050", "GY-271", "C", "PyQt6"]
ekran: yildiz
demo:
  tur: baglanti
  ad: "Open the simulation ↗"
  adres: https://claude.ai/artifact/EwRFr91qokqkKHa9dAEY6E
sira: 1
taslak: true
---

Final project for the Embedded Systems course. A telescope tracking system built on STM32 that runs in both autonomous and manual modes; it maps the stars and locks onto the selected target (GOTO). A stepper motor drives the horizontal axis and a servo the vertical axis. The ground control station is written in Python/PyQt6 and talks over UART.

My role: computing the sensor data.
