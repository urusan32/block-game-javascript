Feature: Music and sound effects

  Scenario: Music for menus and for play
    Given the game has been opened
    Then the menu music is playing
    When I press Enter
    Then the game music is playing
    When I press P
    Then the music is paused
    When I press P
    Then the game music is playing
    When the stack reaches the top
    Then no music is playing
    When I press A, A, A, Enter
    Then the menu music is playing

  Scenario: Music options
    Given the game has been opened
    When I press Down x2, Enter, Down, Right x2
    Then the music loudness is 80%
    When I press Up, Enter
    Then the music loudness is 0%

  Scenario: Sounds in play
    Given a new game
    And the pieces are O O I
    And the stack is
      """
      xxxx..xxxx
      """
    And 9 lines have been cleared
    When I press Left, Right, X, Space
    Then the sounds played are move, move, rotate, lock, clear, levelup

  Scenario: A special sound for four lines
    Given a new game
    And the pieces are I
    And the stack is
      """
      xxxxxxxxx.
      xxxxxxxxx.
      xxxxxxxxx.
      xxxxxxxxx.
      """
    When 800 ms pass
    And I press X, Right x4, Space
    Then the sounds played are rotate, move, move, move, move, lock, clear4
