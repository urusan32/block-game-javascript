Feature: Menus, pausing and options

  Scenario: The main menu
    Given the game has been opened
    Then I am on the menu screen
    And the choices are Start, High Scores, Options, Exit

  Scenario: Exit
    Given the game has been opened
    When I press Up, Enter
    Then the game shuts down
    And I see "Thanks for playing"

  Scenario Outline: Pausing hides the play area and stops time
    Given a new game
    And the pieces are O
    When I press <key>
    Then I am on the paused screen
    And I see "Paused"
    And the play area is hidden
    When 5000 ms pass
    And I press Left
    And I press <key>
    Then I am on the playing screen
    And the play area can be seen
    And the falling piece is at
      """
      4,0 5,0 4,1 5,1
      """

    Examples:
      | key |
      | Esc |
      | P   |

  Scenario: Quitting from pause
    Given a new game
    When I press Q
    Then I am on the playing screen
    When I press P, Q
    Then I am on the menu screen

  Scenario: Changing options
    Given the game has been opened
    When I press Down x2, Enter
    Then I am on the options screen
    When I press Enter
    Then the Music option is Off
    When I press Down, Right x9
    Then the Music volume option is 10
    When I press Left x12
    Then the Music volume option is 0
    When I press Down, Left
    Then the Sound effects option is Off
    When I press Down, Right x12
    Then the Starting level option is 9
    When I press Esc
    Then I am on the menu screen
    When I press Up x2, Enter
    Then the level shown is 9
