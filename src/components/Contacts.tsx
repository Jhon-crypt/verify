'use client';

import {
  Box,
  Typography,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
} from '@mui/material';

interface Contact {
  id: number;
  name: string;
  avatar: string;
}

const contacts: Contact[] = [
  {
    id: 1,
    name: 'Natali Craig',
    avatar: '/avatars/natali.jpg',
  },
  {
    id: 2,
    name: 'Drew Cano',
    avatar: '/avatars/drew.jpg',
  },
  {
    id: 3,
    name: 'Andi Lane',
    avatar: '/avatars/andi.jpg',
  },
  {
    id: 4,
    name: 'Koray Okumus',
    avatar: '/avatars/koray.jpg',
  },
  {
    id: 5,
    name: 'Kate Morrison',
    avatar: '/avatars/kate.jpg',
  },
  {
    id: 6,
    name: 'Melody Macy',
    avatar: '/avatars/melody.jpg',
  },
];

export default function Contacts() {
  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Contacts
      </Typography>
      <List>
        {contacts.map((contact) => (
          <ListItem
            key={contact.id}
            sx={{
              px: 0,
              py: 1,
              '&:hover': {
                backgroundColor: 'action.hover',
                borderRadius: 1,
              },
              cursor: 'pointer',
            }}
          >
            <ListItemAvatar>
              <Avatar src={contact.avatar} alt={contact.name} />
            </ListItemAvatar>
            <ListItemText
              primary={
                <Typography variant="body2" sx={{ color: 'text.primary' }}>
                  {contact.name}
                </Typography>
              }
            />
          </ListItem>
        ))}
      </List>
    </Box>
  );
} 