"""
Neon Duel - Flask Backend
-------------------------
Serves the web game and decides round winners on the server using
random.choice() for the computer's move and if/elif conditions.
"""

import random
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# The three valid moves in Rock Paper Scissors
CHOICES = ["rock", "paper", "scissors"]


def decide_winner(p1_choice, p2_choice):
    """Return 'draw', 'p1', or 'p2' along with a short battle message."""
    if p1_choice == p2_choice:
        return "draw", "Both fighters picked the same move!"
    elif p1_choice == "rock" and p2_choice == "scissors":
        return "p1", "Rock smashes Scissors"
    elif p1_choice == "paper" and p2_choice == "rock":
        return "p1", "Paper wraps Rock"
    elif p1_choice == "scissors" and p2_choice == "paper":
        return "p1", "Scissors cuts Paper"
    elif p2_choice == "rock" and p1_choice == "scissors":
        return "p2", "Rock smashes Scissors"
    elif p2_choice == "paper" and p1_choice == "rock":
        return "p2", "Paper wraps Rock"
    elif p2_choice == "scissors" and p1_choice == "paper":
        return "p2", "Scissors cuts Paper"
    else:
        return "draw", "Unknown move combination"


@app.route("/")
def index():
    """Render the main Neon Duel game page."""
    return render_template("index.html")


@app.route("/api/play", methods=["POST"])
def play_round():
    """
    Resolve a single round.
    Expected JSON payload:
      {
        "mode": "1p" or "2p",
        "p1_choice": "rock" | "paper" | "scissors",
        "p2_choice": "rock" | "paper" | "scissors" (required for 2p mode)
      }
    """
    data = request.get_json(silent=True) or {}
    mode = data.get("mode", "1p")
    p1_choice = str(data.get("p1_choice", "")).strip().lower()

    if p1_choice not in CHOICES:
        return jsonify({"error": "Invalid Player 1 choice."}), 400

    if mode == "1p":
        # Computer picks randomly using random.choice()
        p2_choice = random.choice(CHOICES)
    elif mode == "2p":
        p2_choice = str(data.get("p2_choice", "")).strip().lower()
        if p2_choice not in CHOICES:
            return jsonify({"error": "Invalid Player 2 choice."}), 400
    else:
        return jsonify({"error": "Invalid game mode."}), 400

    winner, reason = decide_winner(p1_choice, p2_choice)

    return jsonify(
        {
            "p1_choice": p1_choice,
            "p2_choice": p2_choice,
            "winner": winner,
            "reason": reason,
        }
    )


if __name__ == "__main__":
    # Run the development server locally on port 5000
    app.run(debug=True, host="127.0.0.1", port=5000)
