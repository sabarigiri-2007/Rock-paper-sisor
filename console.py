"""
Neon Duel - Terminal (Console) Edition
--------------------------------------
A beginner-friendly Rock Paper Scissors game using input(), loops,
random.choice(), and if/elif/else statements.
"""

import random

CHOICES = ["rock", "paper", "scissors"]
SHORTCUTS = {"r": "rock", "p": "paper", "s": "scissors"}
MAX_HEALTH = 5


def decide_winner(player_choice, cpu_choice):
    """Compare two choices using if/elif statements."""
    if player_choice == cpu_choice:
        return "draw"
    elif player_choice == "rock" and cpu_choice == "scissors":
        return "player"
    elif player_choice == "paper" and cpu_choice == "rock":
        return "player"
    elif player_choice == "scissors" and cpu_choice == "paper":
        return "player"
    else:
        return "cpu"


def health_bar(hp):
    """Return a simple visual health bar made of 5 blocks."""
    filled = "■" * hp
    empty = "□" * (MAX_HEALTH - hp)
    return f"[{filled}{empty}] {hp}/{MAX_HEALTH}"


def main():
    print("=" * 44)
    print("        NEON DUEL  //  CONSOLE EDITION      ")
    print("=" * 44)

    player_name = input("Enter your fighter name (default: Player 1): ").strip()
    if player_name == "":
        player_name = "Player 1"

    playing = True
    while playing:
        player_hp = MAX_HEALTH
        cpu_hp = MAX_HEALTH
        player_streak = 0
        cpu_streak = 0
        history = []
        round_num = 1

        print(f"\nWelcome, {player_name}! First to drop the rival to 0 HP wins.")

        # Main match loop: keep playing while both fighters have health left
        while player_hp > 0 and cpu_hp > 0:
            print("\n" + "-" * 44)
            print(f"ROUND {round_num}")
            print(f"{player_name:12}: {health_bar(player_hp)}")
            print(f"{'CYBER-CPU':12}: {health_bar(cpu_hp)}")

            raw = input("Choose (R)ock, (P)aper, (S)cissors or (Q)uit: ").strip().lower()

            if raw == "q" or raw == "quit":
                print("\nExiting Neon Duel. See you in the arena!")
                return

            # Convert shortcut letter to full move name if needed
            if raw in SHORTCUTS:
                player_choice = SHORTCUTS[raw]
            elif raw in CHOICES:
                player_choice = raw
            else:
                print("Invalid choice! Please type R, P, S, rock, paper, or scissors.")
                continue

            # Computer makes a random choice
            cpu_choice = random.choice(CHOICES)

            print(f"\n{player_name} chose: {player_choice.upper()}")
            print(f"CYBER-CPU chose: {cpu_choice.upper()}")

            result = decide_winner(player_choice, cpu_choice)

            if result == "draw":
                print(">> DRAW! No health blocks lost.")
                player_streak = 0
                cpu_streak = 0
                history.append(f"R{round_num}: DRAW ({player_choice[0].upper()} vs {cpu_choice[0].upper()})")
            elif result == "player":
                cpu_hp -= 1
                player_streak += 1
                cpu_streak = 0
                print(f">> {player_name.upper()} WINS THE ROUND! CYBER-CPU loses 1 HP.")
                if player_streak >= 3:
                    print(f"   *** COMBO x{player_streak}! ***")
                history.append(f"R{round_num}: {player_name} WIN ({player_choice[0].upper()} vs {cpu_choice[0].upper()})")
            elif result == "cpu":
                player_hp -= 1
                cpu_streak += 1
                player_streak = 0
                print(f">> CYBER-CPU WINS THE ROUND! {player_name} loses 1 HP.")
                if cpu_streak >= 3:
                    print(f"   *** CPU COMBO x{cpu_streak}! ***")
                history.append(f"R{round_num}: CPU WIN ({player_choice[0].upper()} vs {cpu_choice[0].upper()})")

            # Keep only the last 5 rounds in history
            if len(history) > 5:
                history.pop(0)

            print("Last rounds: " + " | ".join(history))
            round_num += 1

        # Match finished: announce winner
        print("\n" + "=" * 44)
        if player_hp == 0:
            print("  VICTORY: CYBER-CPU DOMINATES THE ARENA!   ")
        else:
            print(f"  VICTORY: {player_name.upper()} WINS THE MATCH!")
        print("=" * 44)

        again = input("\nPlay again? (y/n): ").strip().lower()
        if again != "y" and again != "yes":
            playing = False

    print("Thanks for playing Neon Duel!")


if __name__ == "__main__":
    main()
