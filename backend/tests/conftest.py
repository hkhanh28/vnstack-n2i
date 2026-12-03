import os
import sys

# Ensure the backend package root is importable so tests can `import main`.
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))