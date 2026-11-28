import random


class Character:
    def __init__(self, name, hp, attack):
        self.name = name
        self.hp = hp
        self.attack = attack
    def is_alive(self):
          return self.hp > 0

    def take_damage(self, amount):
        self.hp -= amount
        if self.hp < 0:
            self.hp = 0

    def hit(self, other):
        other.take_damage(self.attack)

    def __str__(self):
        return f"{self.name} [HP: {self.hp}]"

class Warrior(Character):
    def __init__(self, name, hp, attack, armor):
        super().__init__(name, hp, attack)
        self.armor = armor
    def take_damage(self, amount):
        actual_damage = amount - self.armor 
        if actual_damage < 0:
            actual_damage = 0
        super().take_damage(actual_damage)

class Mage(Character):
    def __init__(self, name, hp, attack):
        super().__init__(name, hp, attack)
        self.mana = 30
    def hit(self, other):
        if self.mana >= 10:
            self.mana -= 10
            other.take_damage(self.attack * 2)
        else:
            super().hit(other)

class Archer(Character):
    def __init__(self, name, hp, attack):
        super().__init__(name, hp, attack)
      
    def hit(self,other):
        chance = random.randint(1, 20)
        if chance < 10: 
            print("MISS")
        elif chance > 15:
            damage = self.attack * 3
        else: 
            damage = self.attack 
        super().hit (other)





def battle(a, b):
    times = 0
    while a.is_alive() and b.is_alive():
        a.hit(b)
        if not b.is_alive():
            return a
            
        b.hit(a)
        if not a.is_alive():
            return b
            
        times += 1
        print(f"battle {times}")
        print(f"Name: {a.name}, HP: {a.hp}")
        print(f"Name: {b.name}, HP: {b.hp}")
        print("-" * 10)


# Тулаан!
w = Warrior("Батаа", 100, 12, 4)
m = Archer ("Сараа", 80, 15)
winner = battle(w, m)
print("Ялагч:", winner)





