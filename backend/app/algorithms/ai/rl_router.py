"""
Reinforcement Learning Router using Q-Learning.
A simplified but functional RL agent for pathfinding.
"""

import numpy as np
from typing import List, Dict, Tuple, Optional, Any
from dataclasses import dataclass, field
from collections import defaultdict
import random
import networkx as nx


@dataclass
class RLStep:
    """Represents a single step in RL execution."""
    episode: int
    step: int
    state: int
    action: int
    next_state: int
    reward: float
    q_value: float
    epsilon: float

    def to_dict(self) -> dict:
        return {
            "episode": self.episode,
            "step": self.step,
            "state": self.state,
            "action": self.action,
            "next_state": self.next_state,
            "reward": self.reward,
            "q_value": self.q_value,
            "epsilon": self.epsilon,
        }


@dataclass
class RLResult:
    """Result of RL pathfinding."""
    path: List[int]
    total_reward: float
    episodes_trained: int
    final_epsilon: float
    convergence_history: List[float]
    steps: List[RLStep] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "path": self.path,
            "total_reward": self.total_reward,
            "episodes_trained": self.episodes_trained,
            "final_epsilon": self.final_epsilon,
            "convergence_history": self.convergence_history,
            "path_length": len(self.path),
            "steps": [s.to_dict() for s in self.steps],
        }


class QLearningRouter:
    """
    Q-Learning based router for graph navigation.

    The agent learns to navigate from any node to a target by:
    1. Exploring the graph through episodes
    2. Updating Q-values based on rewards
    3. Gradually shifting from exploration to exploitation
    """

    def __init__(
        self,
        graph: nx.MultiDiGraph,
        learning_rate: float = 0.1,
        discount_factor: float = 0.95,
        epsilon_start: float = 1.0,
        epsilon_end: float = 0.01,
        epsilon_decay: float = 0.995,
    ):
        self.graph = graph
        self.alpha = learning_rate
        self.gamma = discount_factor
        self.epsilon = epsilon_start
        self.epsilon_end = epsilon_end
        self.epsilon_decay = epsilon_decay

        # Q-table: state -> action -> Q-value
        self.q_table: Dict[int, Dict[int, float]] = defaultdict(
            lambda: defaultdict(float)
        )

        # Build adjacency for faster lookup
        self.neighbors: Dict[int, List[int]] = {}
        self.edge_weights: Dict[Tuple[int, int], float] = {}

        for node in graph.nodes():
            self.neighbors[node] = list(graph.neighbors(node))

        for u, v, data in graph.edges(data=True):
            weight = data.get("length", 1.0)
            self.edge_weights[(u, v)] = weight

    def get_actions(self, state: int) -> List[int]:
        """Get available actions (neighbors) from a state."""
        return self.neighbors.get(state, [])

    def get_reward(
        self,
        state: int,
        action: int,
        next_state: int,
        target: int,
    ) -> float:
        """
        Calculate reward for taking an action.

        Rewards:
        - Reaching target: +100
        - Moving closer to target: +1
        - Moving away: -1
        - Step penalty: -0.1 (encourages shorter paths)
        """
        if next_state == target:
            return 100.0

        # Distance-based reward using edge weight
        edge_weight = self.edge_weights.get((state, next_state), 1.0)
        step_penalty = -0.1 * (edge_weight / 100)  # Normalize

        # Heuristic: are we getting closer?
        if target in self.neighbors.get(next_state, []):
            return 10.0 + step_penalty  # Close to target
        elif len(self.neighbors.get(next_state, [])) > 0:
            return step_penalty  # Valid move
        else:
            return -10.0  # Dead end

    def choose_action(self, state: int, explore: bool = True) -> Optional[int]:
        """Choose action using epsilon-greedy policy."""
        actions = self.get_actions(state)
        if not actions:
            return None

        if explore and random.random() < self.epsilon:
            return random.choice(actions)
        else:
            # Exploit: choose best Q-value
            q_values = {a: self.q_table[state][a] for a in actions}
            max_q = max(q_values.values()) if q_values else 0
            best_actions = [a for a, q in q_values.items() if q == max_q]
            return random.choice(best_actions)

    def update_q_value(
        self,
        state: int,
        action: int,
        reward: float,
        next_state: int,
    ) -> float:
        """Update Q-value using Q-learning update rule."""
        current_q = self.q_table[state][action]

        # Get max Q-value for next state
        next_actions = self.get_actions(next_state)
        if next_actions:
            max_next_q = max(self.q_table[next_state][a] for a in next_actions)
        else:
            max_next_q = 0

        # Q-learning update
        new_q = current_q + self.alpha * (
            reward + self.gamma * max_next_q - current_q
        )
        self.q_table[state][action] = new_q

        return new_q

    def train(
        self,
        start: int,
        target: int,
        episodes: int = 100,
        max_steps: int = 200,
        record_steps: bool = False,
    ) -> Tuple[List[float], List[RLStep]]:
        """
        Train the Q-learning agent.

        Returns convergence history and optional step records.
        """
        convergence_history = []
        steps: List[RLStep] = []

        for episode in range(episodes):
            state = start
            episode_reward = 0
            visited = set()

            for step in range(max_steps):
                if state == target:
                    break

                visited.add(state)
                action = self.choose_action(state, explore=True)

                if action is None or action in visited:
                    # Dead end or loop - penalize and restart
                    break

                next_state = action
                reward = self.get_reward(state, action, next_state, target)
                new_q = self.update_q_value(state, action, reward, next_state)

                if record_steps and episode % 10 == 0:
                    steps.append(RLStep(
                        episode=episode,
                        step=step,
                        state=state,
                        action=action,
                        next_state=next_state,
                        reward=reward,
                        q_value=new_q,
                        epsilon=self.epsilon,
                    ))

                episode_reward += reward
                state = next_state

            convergence_history.append(episode_reward)

            # Decay epsilon
            self.epsilon = max(
                self.epsilon_end,
                self.epsilon * self.epsilon_decay
            )

        return convergence_history, steps

    def find_path(
        self,
        start: int,
        target: int,
        max_steps: int = 200,
    ) -> Tuple[List[int], float]:
        """
        Find path using learned Q-values (exploitation only).
        """
        path = [start]
        state = start
        total_reward = 0
        visited = set()

        for _ in range(max_steps):
            if state == target:
                break

            visited.add(state)
            action = self.choose_action(state, explore=False)

            if action is None or action in visited:
                break

            next_state = action
            reward = self.get_reward(state, action, next_state, target)
            total_reward += reward

            path.append(next_state)
            state = next_state

        return path, total_reward


def rl_pathfinding(
    graph: nx.MultiDiGraph,
    source: int,
    target: int,
    episodes: int = 100,
    learning_rate: float = 0.1,
    discount_factor: float = 0.95,
    record_steps: bool = True,
) -> RLResult:
    """
    Find path using Q-Learning reinforcement learning.

    Args:
        graph: NetworkX graph
        source: Start node
        target: Destination node
        episodes: Number of training episodes
        learning_rate: Q-learning alpha
        discount_factor: Q-learning gamma
        record_steps: Whether to record training steps
    """
    router = QLearningRouter(
        graph,
        learning_rate=learning_rate,
        discount_factor=discount_factor,
    )

    # Train the agent
    convergence_history, steps = router.train(
        source, target,
        episodes=episodes,
        record_steps=record_steps,
    )

    # Find path using learned policy
    path, total_reward = router.find_path(source, target)

    return RLResult(
        path=path,
        total_reward=total_reward,
        episodes_trained=episodes,
        final_epsilon=router.epsilon,
        convergence_history=convergence_history,
        steps=steps if record_steps else [],
    )


class SARSARouter(QLearningRouter):
    """
    SARSA (State-Action-Reward-State-Action) variant.
    On-policy learning - updates based on actual next action taken.
    """

    def train(
        self,
        start: int,
        target: int,
        episodes: int = 100,
        max_steps: int = 200,
        record_steps: bool = False,
    ) -> Tuple[List[float], List[RLStep]]:
        """Train using SARSA update rule."""
        convergence_history = []
        steps: List[RLStep] = []

        for episode in range(episodes):
            state = start
            action = self.choose_action(state, explore=True)
            episode_reward = 0
            visited = set()

            for step in range(max_steps):
                if state == target or action is None:
                    break

                visited.add(state)
                next_state = action
                reward = self.get_reward(state, action, next_state, target)

                # SARSA: choose next action before update
                next_action = self.choose_action(next_state, explore=True)

                # SARSA update (uses actual next action, not max)
                current_q = self.q_table[state][action]
                next_q = self.q_table[next_state][next_action] if next_action else 0
                new_q = current_q + self.alpha * (
                    reward + self.gamma * next_q - current_q
                )
                self.q_table[state][action] = new_q

                if record_steps and episode % 10 == 0:
                    steps.append(RLStep(
                        episode=episode,
                        step=step,
                        state=state,
                        action=action,
                        next_state=next_state,
                        reward=reward,
                        q_value=new_q,
                        epsilon=self.epsilon,
                    ))

                episode_reward += reward
                state = next_state
                action = next_action

            convergence_history.append(episode_reward)
            self.epsilon = max(self.epsilon_end, self.epsilon * self.epsilon_decay)

        return convergence_history, steps
