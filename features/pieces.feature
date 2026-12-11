Feature: Pieces falling and locking

  Scenario: A new game
    Given a new game
    Then the play area is empty apart from the falling piece
    And the score shown is 0
    And the level shown is 0
    And the lines shown is 0

  Scenario: The bag of 7
    Given a new game
    When I deal 70 pieces
    Then every 7 pieces dealt contain each shape once

  Scenario Outline: Pieces start centred in the top two rows
    Given a new game
    And the pieces are <shape>
    Then the falling piece is at
      """
      <cells>
      """

    Examples:
      | shape | cells           |
      | I     | 3,0 4,0 5,0 6,0 |
      | O     | 4,0 5,0 4,1 5,1 |
      | T     | 4,0 3,1 4,1 5,1 |
      | S     | 4,0 5,0 3,1 4,1 |
      | Z     | 3,0 4,0 4,1 5,1 |
      | J     | 3,0 3,1 4,1 5,1 |
      | L     | 5,0 3,1 4,1 5,1 |

  Scenario: The next piece is shown and comes next
    Given a new game
    And the pieces are T S
    Then the next piece shown is S
    When I press Space
    Then the falling piece is S

  Scenario Outline: Gravity gets faster with the level
    Given a new game at level 0
    And the pieces are O
    And <lines> lines have been cleared
    When <early> ms pass
    Then the falling piece is at
      """
      4,0 5,0 4,1 5,1
      """
    When 1 ms pass
    Then the falling piece is at
      """
      4,1 5,1 4,2 5,2
      """

    Examples:
      | lines | early |
      | 0     | 799   |
      | 10    | 719   |
      | 20    | 629   |
      | 30    | 549   |
      | 40    | 469   |
      | 50    | 379   |
      | 60    | 299   |
      | 70    | 219   |
      | 80    | 129   |
      | 90    | 99    |
      | 100   | 79    |
      | 120   | 79    |
      | 130   | 69    |
      | 150   | 69    |
      | 160   | 49    |
      | 250   | 49    |

  Scenario: A resting piece can slide until the next tick
    Given a new game
    And the pieces are O T
    When 14400 ms pass
    And 799 ms pass
    And I press Left
    Then the falling piece is at
      """
      3,18 4,18 3,19 4,19
      """
    When 1 ms pass
    Then the falling piece is T
    And the bottom of the play area is
      """
      ...xx.....
      ...xx.....
      """

  Scenario: Sliding off a ledge at the last moment lets the piece keep falling
    Given a new game
    And the pieces are O
    And the stack is
      """
      ....xx....
      """
    When 13600 ms pass
    And 799 ms pass
    And I press Left x2
    And 1 ms pass
    Then the falling piece is at
      """
      2,18 3,18 2,19 3,19
      """

  Scenario: Holding a sideways key repeats the move
    Given a new game
    And the pieces are O
    When I hold Left
    And 169 ms pass
    Then the falling piece is at
      """
      3,0 4,0 3,1 4,1
      """
    When 1 ms pass
    Then the falling piece is at
      """
      2,0 3,0 2,1 3,1
      """
    When 50 ms pass
    Then the falling piece is at
      """
      1,0 2,0 1,1 2,1
      """
    When I let go of Left
    And 200 ms pass
    Then the falling piece is at
      """
      1,0 2,0 1,1 2,1
      """

  Scenario: Pieces stop at the walls
    Given a new game
    And the pieces are O
    When I press Right x9
    Then the falling piece is at
      """
      8,0 9,0 8,1 9,1
      """

  Scenario: Pieces can't slide into the stack
    Given a new game
    And the pieces are O
    And column 3 is filled up to row 1
    When I press Left
    Then the falling piece is at
      """
      4,0 5,0 4,1 5,1
      """

  Scenario: Soft drop
    Given a new game
    And the pieces are O
    When 400 ms pass
    And I hold Down
    And 0 ms pass
    And 100 ms pass
    Then the falling piece is at
      """
      4,3 5,3 4,4 5,4
      """
    And the score shown is 3
    When I let go of Down
    And 799 ms pass
    Then the score shown is 3

  Scenario: Soft drop locks on a tick that can't move the piece
    Given a new game
    And the pieces are O T
    When I hold Down
    And 900 ms pass
    Then the falling piece is O
    And the score shown is 18
    When 50 ms pass
    Then the falling piece is T

  Scenario: Hard drop locks at once
    Given a new game
    And the pieces are O T
    When I press Space
    Then the falling piece is T
    And the score shown is 36
    And the bottom of the play area is
      """
      ....xx....
      ....xx....
      """
